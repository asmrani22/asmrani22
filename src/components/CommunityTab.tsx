'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  MessagesSquare,
  Star,
  Send,
  Heart,
  Trash2,
  ShieldCheck,
  Reply,
  Globe,
  Clock,
  RefreshCw,
  Loader2,
  Lock,
  PenLine,
  Search,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { getCountry } from '@/lib/countries';
import {
  AppReview,
  COMMUNITY_UPDATED_EVENT,
  CommunityPost,
  CommunityPostLike,
  deleteAppReview,
  deleteCommunityPost,
  fetchAppReviews,
  fetchCommunityPostLikes,
  fetchCommunityPosts,
  insertAppReview,
  insertCommunityPost,
  saveAppReviewAdminReply,
  saveCommunityPostAdminReply,
  toggleCommunityPostLike,
} from '@/lib/db';
import { CommunityFocusTarget } from '@/lib/useGlobalNotifications';

const COMMUNITY_CATEGORIES = [
  {
    label: 'حلول أعطال الهاردوير',
    chipClass: 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-900',
  },
  {
    label: 'تجارب التعامل مع العملاء',
    chipClass: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900',
  },
  {
    label: 'نصائح عامة',
    chipClass: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900',
  },
  {
    label: 'أسئلة واستفسارات',
    chipClass: 'bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-900',
  },
];

const QUICK_FILTERS = ['الكل', 'حلول أعطال الهاردوير', 'تجارب التعامل مع العملاء', 'نصائح عامة'];

const RATING_LABELS: Record<number, string> = {
  1: 'ضعيف',
  2: 'يحتاج تطوير',
  3: 'جيد',
  4: 'جيد جداً',
  5: 'ممتاز',
};

function categoryChipClass(category: string): string {
  return (
    COMMUNITY_CATEGORIES.find((c) => c.label === category)?.chipClass ||
    'bg-muted text-muted-foreground border-border'
  );
}

function formatPublishTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso || '';
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function initialsOf(name: string): string {
  const trimmed = (name || '').trim();
  return trimmed ? trimmed.charAt(0) : 'و';
}

function StarRow({ value, starClass = 'w-4 h-4' }: { value: number; starClass?: string }) {
  const rounded = Math.round(Math.min(5, Math.max(0, value)));
  return (
    <span className="inline-flex items-center gap-0.5" dir="ltr">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${starClass} ${star <= rounded ? 'text-amber-500' : 'text-muted-foreground/35'}`}
          fill={star <= rounded ? 'currentColor' : 'none'}
        />
      ))}
    </span>
  );
}

interface CommunityTabProps {
  myUserId: string | null;
  myWorkshopId: string | null;
  authorName: string;
  shopName: string;
  countryId: string;
  isSuperAdmin?: boolean;
  isGuestMode?: boolean;
  onBeforeGuestAction?: () => boolean;
  focusTarget?: CommunityFocusTarget | null;
}

export default function CommunityTab({
  myUserId,
  myWorkshopId,
  authorName,
  shopName,
  countryId,
  isSuperAdmin = false,
  isGuestMode = false,
  onBeforeGuestAction,
  focusTarget = null,
}: CommunityTabProps) {
  const [activeSubTab, setActiveSubTab] = useState<'posts' | 'reviews'>('posts');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [likes, setLikes] = useState<CommunityPostLike[]>([]);
  const [reviews, setReviews] = useState<AppReview[]>([]);
  const [postCategory, setPostCategory] = useState<string>(COMMUNITY_CATEGORIES[0].label);
  const [postContent, setPostContent] = useState('');
  const [publishingPost, setPublishingPost] = useState(false);
  const [myRating, setMyRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [replyingTo, setReplyingTo] = useState<{ kind: 'post' | 'review'; id: string } | null>(null);
  const [replyText, setReplyText] = useState('');
  const [savingReply, setSavingReply] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [likingPostId, setLikingPostId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState('الكل');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const loadCommunityData = async (showRefresh = false) => {
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    const [fetchedPosts, fetchedLikes, fetchedReviews] = await Promise.all([
      fetchCommunityPosts(),
      fetchCommunityPostLikes(),
      fetchAppReviews(),
    ]);
    setPosts(fetchedPosts);
    setLikes(fetchedLikes);
    setReviews(fetchedReviews);
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    void loadCommunityData(false);
  }, []);

  useEffect(() => {
    const onCommunityUpdated = () => {
      void loadCommunityData(true);
    };
    window.addEventListener(COMMUNITY_UPDATED_EVENT, onCommunityUpdated);
    return () => {
      window.removeEventListener(COMMUNITY_UPDATED_EVENT, onCommunityUpdated);
    };
  }, []);

  useEffect(() => {
    if (!focusTarget) return;
    setActiveSubTab(focusTarget.targetKind);
    setSearchQuery('');
    setActiveCategoryFilter('الكل');
    setHighlightedId(focusTarget.targetId);
  }, [focusTarget]);

  useEffect(() => {
    if (!focusTarget || !highlightedId || loading) return;
    const scrollTimer = window.setTimeout(() => {
      document
        .getElementById(`community-${focusTarget.targetKind}-${focusTarget.targetId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 350);
    const clearTimer = window.setTimeout(() => setHighlightedId(null), 3500);
    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearTimer);
    };
  }, [focusTarget, highlightedId, loading]);

  const averageRating = useMemo(
    () => (reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0),
    [reviews]
  );

  const ratingCounts = useMemo(
    () =>
      [5, 4, 3, 2, 1].map((star) => ({
        star,
        count: reviews.filter((r) => r.rating === star).length,
      })),
    [reviews]
  );

  const normalizedSearchQuery = searchQuery.trim().toLowerCase();

  const filteredPosts = useMemo(
    () =>
      posts.filter((post) => {
        if (activeCategoryFilter !== 'الكل' && post.category !== activeCategoryFilter) return false;
        if (!normalizedSearchQuery) return true;
        return [post.content, post.authorName, post.shopName, post.category].some((field) =>
          (field || '').toLowerCase().includes(normalizedSearchQuery)
        );
      }),
    [posts, activeCategoryFilter, normalizedSearchQuery]
  );

  const filteredReviews = useMemo(
    () =>
      reviews.filter((review) => {
        if (!normalizedSearchQuery) return true;
        return [review.reviewText, review.authorName, review.shopName].some((field) =>
          (field || '').toLowerCase().includes(normalizedSearchQuery)
        );
      }),
    [reviews, normalizedSearchQuery]
  );

  const isFiltering = normalizedSearchQuery !== '' || activeCategoryFilter !== 'الكل';
  const activeResultCount = activeSubTab === 'posts' ? filteredPosts.length : filteredReviews.length;

  const blockedForGuest = (): boolean => {
    if (!isGuestMode) return false;
    onBeforeGuestAction?.();
    return true;
  };

  const handlePublishPost = async () => {
    if (blockedForGuest()) return;
    const content = postContent.trim();
    if (!content) {
      toast.error('يرجى كتابة نص المشاركة أولاً');
      return;
    }
    if (!myWorkshopId) {
      toast.error('تعذّر تحديد ورشتك حالياً. سجّل الدخول بحساب ورشة لنشر مشاركتك في المجتمع');
      return;
    }
    setPublishingPost(true);
    try {
      const result = await insertCommunityPost({
        workshopId: myWorkshopId,
        authorName: authorName || 'صاحب ورشة',
        shopName: shopName || 'ورشة',
        countryId: countryId || 'SA',
        category: postCategory || 'نصائح عامة',
        content,
      });
      if (!result.data) {
        toast.error(
          result.error
            ? `تعذّر نشر المشاركة حالياً: ${result.error}`
            : 'تعذّر نشر المشاركة حالياً. تأكد من اتصالك وحاول مجدداً'
        );
        return;
      }
      setPostContent('');
      await loadCommunityData(true);
      toast.success('تم نشر مشاركتك في مجتمع الورش بنجاح');
    } finally {
      setPublishingPost(false);
    }
  };

  const likeCountFor = (post: CommunityPost) =>
    Math.max(post.likesCount || 0, likes.filter((l) => l.postId === post.id).length);

  const isLikedByMe = (postId: string) =>
    likes.some(
      (l) =>
        l.postId === postId &&
        ((!!myUserId && l.userId === myUserId) ||
          (!!myWorkshopId && l.workshopId === myWorkshopId))
    );

  const handleToggleLike = async (post: CommunityPost) => {
    if (blockedForGuest()) return;
    if (!myUserId && !myWorkshopId) {
      toast.error('تعذّر تحديد حسابك حالياً. سجّل الدخول بحساب ورشة لتتمكن من الإعجاب بالمشاركات');
      return;
    }
    if (likingPostId) return;
    const currentlyLiked = isLikedByMe(post.id);
    const baseCount = likeCountFor(post);
    setLikingPostId(post.id);
    setLikes((prev) =>
      currentlyLiked
        ? prev.filter(
            (l) =>
              !(
                l.postId === post.id &&
                ((!!myUserId && l.userId === myUserId) ||
                  (!!myWorkshopId && l.workshopId === myWorkshopId))
              )
          )
        : [...prev, { postId: post.id, userId: myUserId || '', workshopId: myWorkshopId || undefined }]
    );
    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id
          ? { ...p, likesCount: Math.max(0, baseCount + (currentlyLiked ? -1 : 1)) }
          : p
      )
    );
    try {
      const result = await toggleCommunityPostLike(
        post.id,
        myUserId,
        myWorkshopId,
        baseCount
      );
      if (!result.ok) {
        const [freshPosts, freshLikes] = await Promise.all([
          fetchCommunityPosts(),
          fetchCommunityPostLikes(),
        ]);
        setPosts(freshPosts);
        setLikes(freshLikes);
        toast.error(
          result.error
            ? `تعذّر حفظ الإعجاب حالياً: ${result.error}`
            : 'تعذّر حفظ الإعجاب حالياً. حاول مجدداً'
        );
        return;
      }
      if (typeof result.likesCount === 'number') {
        setPosts((prev) =>
          prev.map((p) => (p.id === post.id ? { ...p, likesCount: result.likesCount as number } : p))
        );
      }
      if (result.error) {
        toast.error(`تم حفظ الإعجاب لكن تعذّر تحديث العداد: ${result.error}`);
      }
    } finally {
      setLikingPostId(null);
    }
  };

  const handleSubmitReview = async () => {
    if (blockedForGuest()) return;
    if (!myRating) {
      toast.error('يرجى اختيار تقييمك بالنجوم أولاً');
      return;
    }
    if (!myWorkshopId) {
      toast.error('تعذّر تحديد ورشتك حالياً. سجّل الدخول بحساب ورشة لإرسال تقييمك');
      return;
    }
    setSubmittingReview(true);
    try {
      const result = await insertAppReview({
        workshopId: myWorkshopId,
        authorName: authorName || 'صاحب ورشة',
        shopName: shopName || 'ورشة',
        countryId: countryId || 'SA',
        rating: myRating,
        reviewText: reviewText.trim(),
      });
      if (!result.data) {
        toast.error(
          result.error
            ? `تعذّر إرسال تقييمك حالياً: ${result.error}`
            : 'تعذّر إرسال تقييمك حالياً. تأكد من اتصالك وحاول مجدداً'
        );
        return;
      }
      setMyRating(0);
      setReviewText('');
      await loadCommunityData(true);
      toast.success('شكراً لك! تم إرسال تقييمك بنجاح');
    } finally {
      setSubmittingReview(false);
    }
  };

  const openReplyEditor = (kind: 'post' | 'review', id: string) => {
    const existing =
      kind === 'post'
        ? posts.find((p) => p.id === id)?.adminReply || ''
        : reviews.find((r) => r.id === id)?.adminReply || '';
    setReplyingTo({ kind, id });
    setReplyText(existing);
    setConfirmingDelete(null);
  };

  const handleSaveAdminReply = async (kind: 'post' | 'review', id: string) => {
    const reply = replyText.trim();
    if (!reply) {
      toast.error('يرجى كتابة نص رد الإدارة');
      return;
    }
    setSavingReply(true);
    const nowIso = new Date().toISOString();
    const ok =
      kind === 'post'
        ? await saveCommunityPostAdminReply(id, reply)
        : await saveAppReviewAdminReply(id, reply);
    setSavingReply(false);
    if (!ok) {
      toast.error('تعذّر حفظ رد الإدارة حالياً. حاول مجدداً');
      return;
    }
    if (kind === 'post') {
      setPosts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, adminReply: reply, adminReplyAt: nowIso } : p))
      );
    } else {
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? { ...r, adminReply: reply, adminReplyAt: nowIso } : r))
      );
    }
    setReplyingTo(null);
    setReplyText('');
    toast.success('تم حفظ رد الإدارة بنجاح');
  };

  const handleDeleteAdminReply = async (kind: 'post' | 'review', id: string) => {
    const ok =
      kind === 'post'
        ? await saveCommunityPostAdminReply(id, null)
        : await saveAppReviewAdminReply(id, null);
    if (!ok) {
      toast.error('تعذّر حذف رد الإدارة حالياً. حاول مجدداً');
      return;
    }
    if (kind === 'post') {
      setPosts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, adminReply: null, adminReplyAt: null } : p))
      );
    } else {
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? { ...r, adminReply: null, adminReplyAt: null } : r))
      );
    }
    toast.success('تم حذف رد الإدارة');
  };

  const handleDeleteItem = async (kind: 'post' | 'review', id: string) => {
    setDeletingId(id);
    const ok = kind === 'post' ? await deleteCommunityPost(id) : await deleteAppReview(id);
    setDeletingId(null);
    setConfirmingDelete(null);
    if (!ok) {
      toast.error('تعذّر حذف العنصر حالياً. حاول مجدداً');
      return;
    }
    if (kind === 'post') {
      setPosts((prev) => prev.filter((p) => p.id !== id));
      setLikes((prev) => prev.filter((l) => l.postId !== id));
      toast.success('تم حذف المشاركة بنجاح');
    } else {
      setReviews((prev) => prev.filter((r) => r.id !== id));
      toast.success('تم حذف التقييم بنجاح');
    }
  };

  const renderAuthorHeader = (item: { shopName: string; authorName: string; countryId: string }) => (
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-base font-black text-primary">
        {initialsOf(item.shopName)}
      </div>
      <div className="min-w-0">
        <p className="truncate font-black text-foreground">{item.shopName || 'ورشة صيانة'}</p>
        <p className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          <span>{item.authorName || 'صاحب ورشة'}</span>
          <span aria-hidden>•</span>
          <span className="inline-flex items-center gap-1">
            <Globe className="h-3.5 w-3.5" />
            {getCountry(item.countryId).nameAr}
          </span>
        </p>
      </div>
    </div>
  );

  const renderAdminControls = (kind: 'post' | 'review', id: string) => {
    if (!isSuperAdmin) return null;
    const deleteKey = `${kind}:${id}`;
    if (confirmingDelete === deleteKey) {
      return (
        <span className="flex items-center gap-1.5">
          <span className="text-xs font-black text-rose-600">تأكيد الحذف؟</span>
          <button
            type="button"
            onClick={() => void handleDeleteItem(kind, id)}
            disabled={deletingId === id}
            className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition-all hover:bg-rose-700 disabled:opacity-60"
          >
            {deletingId === id ? 'جارٍ الحذف…' : 'حذف نهائي'}
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDelete(null)}
            className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] font-bold text-muted-foreground transition-all hover:text-foreground"
          >
            إلغاء
          </button>
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => openReplyEditor(kind, id)}
          className="inline-flex items-center gap-1 rounded-lg border border-primary/25 bg-primary/5 px-2.5 py-1.5 text-[11px] font-bold text-primary transition-all hover:bg-primary/10"
        >
          <Reply className="h-3.5 w-3.5" />
          إضافة رد الإدارة
        </button>
        <button
          type="button"
          onClick={() => setConfirmingDelete(deleteKey)}
          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 transition-all hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40"
        >
          <Trash2 className="h-3.5 w-3.5" />
          حذف
        </button>
      </span>
    );
  };

  const renderReplyEditor = (kind: 'post' | 'review', id: string) => {
    if (!replyingTo || replyingTo.kind !== kind || replyingTo.id !== id) return null;
    return (
      <div className="space-y-2 rounded-2xl border border-primary/25 bg-primary/5 p-3">
        <label className="block text-xs font-black text-primary">رد الإدارة</label>
        <textarea
          rows={3}
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          placeholder="اكتب رد الإدارة الرسمي هنا…"
          className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void handleSaveAdminReply(kind, id)}
            disabled={savingReply}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow transition-all hover:opacity-95 disabled:opacity-60"
          >
            {savingReply ? 'جارٍ الحفظ…' : 'حفظ الرد'}
          </button>
          <button
            type="button"
            onClick={() => {
              setReplyingTo(null);
              setReplyText('');
            }}
            className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-bold text-muted-foreground transition-all hover:text-foreground"
          >
            إلغاء
          </button>
        </div>
      </div>
    );
  };

  const renderAdminReplyBlock = (
    kind: 'post' | 'review',
    id: string,
    reply: string | null,
    replyAt: string | null
  ) => {
    if (!reply) return null;
    return (
      <div className="space-y-1.5 rounded-2xl border border-primary/20 bg-primary/5 p-3.5">
        <p className="flex flex-wrap items-center gap-1.5 text-xs font-black text-primary">
          <ShieldCheck className="h-4 w-4" />
          رد الإدارة
          {replyAt && (
            <span className="font-medium text-muted-foreground">({formatPublishTime(replyAt)})</span>
          )}
        </p>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">{reply}</p>
        {isSuperAdmin && (
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => openReplyEditor(kind, id)}
              className="rounded-lg border border-primary/25 bg-card px-2.5 py-1 text-[11px] font-bold text-primary transition-all hover:bg-primary/10"
            >
              تعديل الرد
            </button>
            <button
              type="button"
              onClick={() => void handleDeleteAdminReply(kind, id)}
              className="rounded-lg border border-rose-200 bg-card px-2.5 py-1 text-[11px] font-bold text-rose-600 transition-all hover:bg-rose-50 dark:border-rose-900"
            >
              حذف الرد
            </button>
          </div>
        )}
      </div>
    );
  };
  const postsView = (
    <div className="space-y-4">
      <div className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-xs">
        <h3 className="flex items-center gap-2 font-black text-foreground">
          <PenLine className="h-5 w-5 text-primary" />
          شارك تجربتك مع أصحاب الورش
        </h3>
        <div>
          <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
            تصنيف المشاركة
          </label>
          <select
            value={postCategory}
            onChange={(e) => setPostCategory(e.target.value)}
            className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring sm:max-w-xs"
          >
            {COMMUNITY_CATEGORIES.map((category) => (
              <option key={category.label} value={category.label}>
                {category.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
            تجربتك أو استفسارك
          </label>
          <textarea
            rows={4}
            value={postContent}
            onChange={(e) => setPostContent(e.target.value)}
            placeholder="اكتب تجربتك أو استفسارك هنا… مثال: حل عطل متكرر واجهته في ورشتك، أو طريقة التعامل مع عميل صعب، أو نصيحة وفرت عليك وقتاً ومالاً"
            className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => void handlePublishPost()}
            disabled={publishingPost}
            className="inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:opacity-95 active:scale-[0.99] disabled:opacity-60"
          >
            {isGuestMode ? <Lock className="h-4 w-4" /> : <Send className="h-4 w-4" />}
            {publishingPost ? 'جارٍ النشر…' : 'نشر المشاركة'}
          </button>
        </div>
      </div>

      {filteredPosts.length === 0 ? (
        isFiltering ? (
          <div className="space-y-3 rounded-3xl border border-border bg-card p-8 text-center shadow-xs">
            <Search className="mx-auto h-10 w-10 text-muted-foreground/50" />
            <p className="font-black text-foreground">
              لا توجد تجارب مسجلة لهذا الهاتف بعد — كن أول من يشارك تجربته!
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategoryFilter('الكل');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow transition-all hover:opacity-95 active:scale-95"
            >
              عرض جميع المشاركات
            </button>
          </div>
        ) : (
          <div className="space-y-2 rounded-3xl border border-border bg-card p-8 text-center shadow-xs">
            <MessagesSquare className="mx-auto h-10 w-10 text-muted-foreground/50" />
            <p className="font-black text-foreground">لا توجد مشاركات بعد</p>
            <p className="mx-auto max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
              كن أول من يشارك تجربته مع أصحاب الورش أو يسأل عن حل لعطل واجهه في ورشته.
            </p>
          </div>
        )
      ) : (
        filteredPosts.map((post) => {
          const liked = isLikedByMe(post.id);
          return (
            <article
              key={post.id}
              id={`community-posts-${post.id}`}
              className={`space-y-3 rounded-3xl border border-border bg-card p-5 shadow-xs transition-all ${
                highlightedId === post.id
                  ? 'border-primary/60 ring-2 ring-primary ring-offset-2 ring-offset-background'
                  : ''
              }`}
            >
              <div className="flex flex-wrap items-start gap-3">
                {renderAuthorHeader(post)}
                <span
                  className={`ms-auto inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-bold ${categoryChipClass(post.category)}`}
                >
                  {post.category}
                </span>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                {post.content}
              </p>
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  {formatPublishTime(post.createdAt)}
                </span>
                <button
                  type="button"
                  onClick={() => void handleToggleLike(post)}
                  disabled={likingPostId === post.id}
                  aria-label="إعجاب بالمشاركة"
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all disabled:opacity-60 ${
                    liked
                      ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900 dark:bg-rose-950/40'
                      : 'border-border bg-muted/50 text-muted-foreground hover:border-rose-200 hover:text-rose-600'
                  }`}
                >
                  <Heart className="h-4 w-4" fill={liked ? 'currentColor' : 'none'} />
                  {likeCountFor(post)}
                  <span className="hidden sm:inline">إعجاب</span>
                </button>
                <span className="ms-auto flex flex-wrap items-center gap-1.5">
                  {renderAdminControls('post', post.id)}
                </span>
              </div>
              {renderReplyEditor('post', post.id)}
              {renderAdminReplyBlock('post', post.id, post.adminReply, post.adminReplyAt)}
            </article>
          );
        })
      )}
    </div>
  );
  const reviewsView = (
    <div className="space-y-4">
      <div className="grid items-center gap-6 rounded-3xl border border-border bg-card p-6 shadow-xs sm:grid-cols-[auto_1fr]">
        <div className="space-y-1.5 text-center">
          <p className="text-5xl font-black leading-none text-foreground" dir="ltr">
            {reviews.length ? averageRating.toFixed(1) : '—'}
          </p>
          <div className="flex justify-center">
            <StarRow value={averageRating} starClass="h-5 w-5" />
          </div>
          <p className="text-xs text-muted-foreground">
            بناءً على {reviews.length} تقييم من الورش المشتركة
          </p>
        </div>
        <div className="min-w-0 space-y-1.5">
          {ratingCounts.map(({ star, count }) => {
            const pct = reviews.length ? Math.round((count / reviews.length) * 100) : 0;
            return (
              <div key={star} className="flex items-center gap-2 text-xs">
                <span className="flex w-8 items-center gap-0.5 font-bold text-foreground">
                  {star}
                  <Star className="h-3.5 w-3.5 text-amber-500" fill="currentColor" />
                </span>
                <span className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full bg-amber-500 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </span>
                <span className="w-14 shrink-0 text-muted-foreground">
                  {count} ({pct}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-xs">
        <div>
          <h3 className="flex items-center gap-2 font-black text-foreground">
            <Star className="h-5 w-5 text-amber-500" fill="currentColor" />
            قيّم تطبيق مدير الورشة
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            رأيك واقتراحاتك تساعدنا على تطوير المنصة وإضافة المزايا التي تحتاجها ورشتك.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1" dir="ltr">
            {[1, 2, 3, 4, 5].map((star) => {
              const activeValue = hoverRating || myRating;
              return (
                <button
                  key={star}
                  type="button"
                  aria-label={`${star} نجوم`}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setMyRating(star)}
                  className="rounded-md p-0.5 transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-9 w-9 transition-all ${
                      activeValue >= star ? 'text-amber-500' : 'text-muted-foreground/35'
                    }`}
                    fill={activeValue >= star ? 'currentColor' : 'none'}
                  />
                </button>
              );
            })}
          </span>
          {(hoverRating || myRating) > 0 && (
            <span className="text-sm font-black text-amber-600">
              {RATING_LABELS[hoverRating || myRating]}
            </span>
          )}
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
            رأيك أو اقتراحك لتطوير التطبيق
          </label>
          <textarea
            rows={3}
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            placeholder="اكتب رأيك في التطبيق أو اقترح ميزة جديدة تتمنى إضافتها… مثال: أتمنى إضافة تنبيه عند نفاد قطع الغيار"
            className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => void handleSubmitReview()}
            disabled={submittingReview}
            className="inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:opacity-95 active:scale-[0.99] disabled:opacity-60"
          >
            {isGuestMode ? <Lock className="h-4 w-4" /> : <Send className="h-4 w-4" />}
            {submittingReview ? 'جارٍ الإرسال…' : 'إرسال التقييم'}
          </button>
        </div>
      </div>

      {filteredReviews.length === 0 ? (
        isFiltering ? (
          <div className="space-y-3 rounded-3xl border border-border bg-card p-8 text-center shadow-xs">
            <Search className="mx-auto h-10 w-10 text-muted-foreground/50" />
            <p className="font-black text-foreground">
              لا توجد تجارب مسجلة لهذا الهاتف بعد — كن أول من يشارك تجربته!
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategoryFilter('الكل');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow transition-all hover:opacity-95 active:scale-95"
            >
              عرض جميع الآراء
            </button>
          </div>
        ) : (
          <div className="space-y-2 rounded-3xl border border-border bg-card p-8 text-center shadow-xs">
            <Star className="mx-auto h-10 w-10 text-muted-foreground/50" />
            <p className="font-black text-foreground">لا توجد تقييمات بعد</p>
            <p className="mx-auto max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
              كن أول من يقيّم تطبيق مدير الورشة ويشارك رأيه أو اقتراحه لتطوير المنصة.
            </p>
          </div>
        )
      ) : (
        filteredReviews.map((review) => (
          <article
            key={review.id}
            id={`community-reviews-${review.id}`}
            className={`space-y-3 rounded-3xl border border-border bg-card p-5 shadow-xs transition-all ${
              highlightedId === review.id
                ? 'border-primary/60 ring-2 ring-primary ring-offset-2 ring-offset-background'
                : ''
            }`}
          >
            <div className="flex flex-wrap items-start gap-3">
              {renderAuthorHeader(review)}
              <span className="ms-auto">
                <StarRow value={review.rating} />
              </span>
            </div>
            {review.reviewText && (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                {review.reviewText}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                {formatPublishTime(review.createdAt)}
              </span>
              <span className="ms-auto flex flex-wrap items-center gap-1.5">
                {renderAdminControls('review', review.id)}
              </span>
            </div>
            {renderReplyEditor('review', review.id)}
            {renderAdminReplyBlock('review', review.id, review.adminReply, review.adminReplyAt)}
          </article>
        ))
      )}
    </div>
  );

  return (
    <div dir="rtl" className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
          <MessagesSquare className="h-6 w-6" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-black text-foreground">مجتمع الورش والآراء</h2>
          <p className="text-sm text-muted-foreground">
            دردشة وتجارب أصحاب الورش، وآراء المشتركين وتقييمهم لتطبيق مدير الورشة
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadCommunityData(true)}
          disabled={refreshing || loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-muted-foreground transition-all hover:text-foreground disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          تحديث
        </button>
      </div>

      {isGuestMode && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300 sm:text-sm">
            <span className="font-black">وضع الزائر — للقراءة فقط:</span> يمكنك تصفح تجارب الورش
            وآراء المستخدمين، لكن النشر والتقييم والإعجاب متاحة بعد{' '}
            <span className="font-bold">إنشاء حساب ورشة</span>.
          </p>
        </div>
      )}

      <div className="flex gap-1 rounded-2xl bg-muted p-1.5">
        <button
          type="button"
          onClick={() => setActiveSubTab('posts')}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold leading-tight transition-all sm:text-sm ${
            activeSubTab === 'posts'
              ? 'bg-primary text-primary-foreground shadow'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <MessagesSquare className="h-4 w-4 shrink-0" />
          دردشة وتجارب أصحاب الورش
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('reviews')}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold leading-tight transition-all sm:text-sm ${
            activeSubTab === 'reviews'
              ? 'bg-primary text-primary-foreground shadow'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Star className="h-4 w-4 shrink-0" />
          آراؤكم وتقييمكم لتطبيق مدير الورشة
        </button>
      </div>

      <div className="space-y-3 rounded-3xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث باسم الهاتف، الموديل، أو نوع العطل (مثال: Samsung A32، iPhone 13، شحن)..."
            aria-label="بحث في مجتمع الورش والآراء"
            className="w-full rounded-2xl border border-input bg-background px-11 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategoryFilter('الكل');
              }}
              aria-label="مسح البحث"
              title="مسح البحث"
              className="absolute left-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-muted text-muted-foreground transition-all hover:bg-muted/70 hover:text-foreground active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {QUICK_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveCategoryFilter(filter)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all active:scale-95 ${
                activeCategoryFilter === filter
                  ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                  : 'border-border bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              {filter}
            </button>
          ))}
          {isFiltering && (
            <span className="ms-auto text-xs font-bold text-primary">
              تم العثور على {activeResultCount} تجارب مطابقة
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 rounded-3xl border border-border bg-card p-10 text-center shadow-xs">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-bold text-muted-foreground">
            جارٍ تحميل بيانات المجتمع من قاعدة البيانات…
          </p>
        </div>
      ) : activeSubTab === 'posts' ? (
        postsView
      ) : (
        reviewsView
      )}
    </div>
  );
}
