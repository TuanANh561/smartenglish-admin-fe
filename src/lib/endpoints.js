/**
 * TOÀN BỘ ĐƯỜNG DẪN API CỦA ADMIN NẰM Ở ĐÂY — và chỉ ở đây.
 *
 * Quy tắc:
 * - File này chỉ chứa chuỗi đường dẫn, không có logic, không gọi HTTP.
 * - Tham số động viết dạng `:ten`, ví dụ '/admin/users/:id'.
 *   Truyền giá trị qua `api.get(ENDPOINTS.users.detail, { path: { id } })`.
 * - Đường dẫn hiện là DỰ KIẾN (backend chưa có). Khi backend chốt URL thật,
 *   sửa đúng file này, không cần đụng tới code feature.
 * - Nhóm theo 8 service trong schema PostgreSQL (.db/SmartEnglishAI_db.txt).
 */

export const ENDPOINTS = {
  // ── auth-service ────────────────────────────────────────────────
  auth: {
    login: '/auth/admin/login',
    loginVerifyOtp: '/auth/admin/login/verify-otp',
    loginResendOtp: '/auth/admin/login/resend-otp',
    logout: '/auth/logout',
    refresh: '/auth/refresh',
    me: '/users/me',

    updateProfile: '/auth/me',
    changePassword: '/auth/me/password',
  },

  // Quản lý người dùng & phân quyền
  users: {
    list: '/admin/users',
    detail: '/admin/users/:id',
    create: '/admin/users',
    update: '/admin/users/:id',
    remove: '/admin/users/:id',
    lock: '/admin/users/:id/lock',
    unlock: '/admin/users/:id/unlock',
    resetPassword: '/admin/users/:id/reset-password',
    devices: '/admin/users/:id/devices',
  },
  roles: {
    list: '/admin/roles',
    detail: '/admin/roles/:id',
    create: '/admin/roles',
    update: '/admin/roles/:id',
    remove: '/admin/roles/:id',
    resetDefaults: '/admin/roles/:id/reset-defaults',
    permissionGroups: '/admin/roles/permission-groups',
    permissions: '/admin/permissions',
    matrix: '/admin/permissions/matrix',
    assign: '/admin/users/:id/roles',
  },

  // ── content-service ─────────────────────────────────────────────
  topics: {
    list: '/admin/topics',
    detail: '/admin/topics/:id',
    create: '/admin/topics',
    update: '/admin/topics/:id',
    remove: '/admin/topics/:id',
  },
  words: {
    list: '/admin/words',
    trashCount: '/admin/words/trash/count',
    detail: '/admin/words/:id',
    create: '/admin/words',
    update: '/admin/words/:id',
    remove: '/admin/words/:id',
    restore: '/admin/words/:id/restore',
    permanentRemove: '/admin/words/:id/permanent',
    meanings: '/admin/words/:id/meanings',
    import: '/admin/words/import',
    topics: '/admin/words/topics',
    autoLookup: '/admin/words/auto-lookup',
    autoImport: '/admin/words/auto-import',
  },
  phrases: {
    list: '/admin/phrases',
    detail: '/admin/phrases/:id',
    create: '/admin/phrases',
    update: '/admin/phrases/:id',
    remove: '/admin/phrases/:id',
  },
  courses: {
    list: '/admin/courses',
    tree: '/admin/courses/tree',
    detail: '/admin/courses/:id',
    create: '/admin/courses',
    update: '/admin/courses/:id',
    remove: '/admin/courses/:id',
    publish: '/admin/courses/:id/publish',
  },
  lessons: {
    list: '/admin/lessons',
    byCourse: '/admin/lessons',
    detail: '/admin/lessons/:id',
    create: '/admin/lessons',
    update: '/admin/lessons/:id',
    remove: '/admin/lessons/:id',
    reorder: '/admin/lessons/reorder',
    generateAi: '/admin/lessons/generate-ai',
  },
  readings: {
    list: '/admin/readings',
    detail: '/admin/readings/:id',
    create: '/admin/readings',
    update: '/admin/readings/:id',
    remove: '/admin/readings/:id',
  },
  listenings: {
    list: '/admin/listenings',
    detail: '/admin/listenings/:id',
    create: '/admin/listenings',
    update: '/admin/listenings/:id',
    remove: '/admin/listenings/:id',
    uploadAudio: '/admin/listenings/:id/audio',
  },
  pronunciationLessons: {
    list: '/admin/pronunciation-lessons',
    detail: '/admin/pronunciation-lessons/:id',
    create: '/admin/pronunciation-lessons',
    update: '/admin/pronunciation-lessons/:id',
    remove: '/admin/pronunciation-lessons/:id',
    publish: '/admin/pronunciation-lessons/:id/publish',
  },
  grammarLessons: {
    list: '/admin/grammar-lessons',
    topics: '/admin/grammar-lessons/topics',
    detail: '/admin/grammar-lessons/:id',
    create: '/admin/grammar-lessons',
    update: '/admin/grammar-lessons/:id',
    remove: '/admin/grammar-lessons/:id',
    publish: '/admin/grammar-lessons/:id/publish',
    duplicate: '/admin/grammar-lessons/:id/duplicate',
  },

  // ── learning-service (nội dung kiểm tra) ────────────────────────
  quizzes: {
    list: '/admin/quizzes',
    detail: '/admin/quizzes/:id',
    create: '/admin/quizzes',
    update: '/admin/quizzes/:id',
    remove: '/admin/quizzes/:id',
    questions: '/admin/quizzes/:id/questions',
  },
  questions: {
    detail: '/admin/questions/:id',
    create: '/admin/questions',
    update: '/admin/questions/:id',
    remove: '/admin/questions/:id',
  },

  // ── ai-practice-service ─────────────────────────────────────────
  contentReviews: {
    list: '/admin/content-reviews',
    pendingCount: '/admin/content-reviews/pending-count',
    owned: '/admin/content-reviews/owned',
    detail: '/admin/content-reviews/:id',
    approve: '/admin/content-reviews/:id/approve',
    reject: '/admin/content-reviews/:id/reject',
    cancel: '/admin/content-reviews/:id',
    revise: '/admin/content-reviews/:id',
  },
  aiContent: {
    list: '/admin/ai/contents',
    detail: '/admin/ai/contents/:id',
    approve: '/admin/ai/contents/:id/approve',
    reject: '/admin/ai/contents/:id/reject',
    update: '/admin/ai/contents/:id',
    statistics: '/admin/ai/contents/statistics',
  },
  aiSettings: {
    prompts: '/admin/ai/prompts',
    promptDetail: '/admin/ai/prompts/:id',
    updatePrompt: '/admin/ai/prompts/:id',
    quotas: '/admin/ai/quotas',
    updateQuota: '/admin/ai/quotas/:id',
    usage: '/admin/ai/usage',
  },
  aiConfig: {
    config: '/admin/ai/config',
    updateConfig: '/admin/ai/config',
    keys: '/admin/ai/keys',
    activateKey: '/admin/ai/keys/:id/activate',
    deleteKey: '/admin/ai/keys/:id',
    testConnection: '/admin/ai/test-connection',
  },

  // ── payment-service ─────────────────────────────────────────────
  plans: {
    list: '/payment/plans',
    adminList: '/payment/admin/plans',
    detail: '/payment/admin/plans/:id',
    create: '/payment/admin/plans',
    update: '/payment/admin/plans/:id',
    batchSave: '/payment/admin/plans/batch',
    remove: '/payment/admin/plans/:id',
  },
  coupons: {
    list: '/admin/coupons',
    detail: '/admin/coupons/:id',
    create: '/admin/coupons',
    update: '/admin/coupons/:id',
    remove: '/admin/coupons/:id',
    usages: '/admin/coupons/:id/usages',
  },
  orders: {
    list: '/admin/orders',
    detail: '/admin/orders/:id',
    refund: '/admin/orders/:id/refund',
    reconcile: '/admin/orders/reconcile',
    export: '/admin/orders/export',
  },
  subscriptions: {
    list: '/admin/subscriptions',
    detail: '/admin/subscriptions/:id',
    cancel: '/admin/subscriptions/:id/cancel',
  },
  revenue: {
    summary: '/admin/revenue/summary',
    byMonth: '/admin/revenue/by-month',
    byPlan: '/admin/revenue/by-plan',
    report: '/admin/revenue/report',
    transactions: '/admin/revenue/transactions',
    stats: '/admin/revenue/stats',
  },

  // ── Thống kê tổng hợp ───────────────────────────────────────────
  stats: {
    overview: '/admin/stats/overview',
    activeUsers: '/admin/stats/active-users',
    userGrowth: '/admin/stats/user-growth',
    conversion: '/admin/stats/conversion',
    churn: '/admin/stats/churn',
    retention: '/admin/stats/retention',
    featureUsage: '/admin/stats/feature-usage',
    aiUsage: '/admin/stats/ai-usage',
    recentActivity: '/admin/stats/recent-activity',
  },

  // ── notification-service & vận hành hệ thống ────────────────────
  notifications: {
    stream: '/notifications/stream',
    list: '/notifications',
    unreadCount: '/notifications/unread-count',
    markRead: '/notifications/:id/read',
    markAllRead: '/notifications/read-all',
    create: '/notifications',
    remove: '/notifications/:id',
    email: '/notifications/email',
    schedules: '/notifications/schedules',
    removeSchedule: '/notifications/schedules/:id',
    activities: '/notifications/activities',
    logActivity: '/notifications/activities',
    adminList: '/admin/notifications',
    detail: '/admin/notifications/:id',
    send: '/admin/notifications/:id/send',
    templates: '/admin/notifications/templates',
    templateDetail: '/admin/notifications/templates/:id',
  },
  reports: {
    list: '/admin/reports',
    detail: '/admin/reports/:id',
    resolve: '/admin/reports/:id/resolve',
    dismiss: '/admin/reports/:id/dismiss',
  },
  system: {
    activityLog: '/admin/system/activity-log',
    health: '/admin/system/health',
  },

  // ── social-service (MongoDB Atlas) ──────────────────────────────
  social: {
    posts: '/api/v1/social/posts',
    postDetail: '/api/v1/social/posts/:id',
    postLike: '/api/v1/social/posts/:id/like',
    postComment: '/api/v1/social/posts/:id/comments',
    deleteComment: '/api/v1/social/posts/:postId/comments/:commentId',
    conversations: '/api/v1/social/conversations',
    directConversation: '/api/v1/social/conversations/direct',
    groupConversation: '/api/v1/social/conversations/group',
    messages: '/api/v1/social/conversations/:id/messages',
    sharePost: '/api/v1/social/conversations/:id/share-post',
    friends: '/api/v1/social/friends',
    friendRequests: '/api/v1/social/friends/requests',
    sentFriendRequests: '/api/v1/social/friends/sent-requests',
    sendFriendRequest: '/api/v1/social/friends/request',
    respondFriend: '/api/v1/social/friends/respond',
    unreadCount: '/api/v1/social/conversations/unread-count',
    markAsRead: '/api/v1/social/conversations/:id/read',
    typing: '/api/v1/social/conversations/:id/typing',
  },

  // ── teacher-service ─────────────────────────────────────────────
  teacher: {
    classes: '/api/v1/teacher/classes',
    classDetail: '/api/v1/teacher/classes/:id',
    classTrash: '/api/v1/teacher/classes/trash',
    restoreClass: '/api/v1/teacher/classes/:id/restore',
    deleteClassPermanent: '/api/v1/teacher/classes/:id/permanent',
    classMembers: '/api/v1/teacher/classes/:id/members',
    removeMember: '/api/v1/teacher/classes/:id/members/:userId',
    assignments: '/api/v1/teacher/classes/:id/assignments',
    submitAssignment: '/api/v1/teacher/classes/assignments/:assignmentId/submit',
    assignmentSubmissions: '/api/v1/teacher/classes/assignments/:assignmentId/submissions',
    mySubmission: '/api/v1/teacher/classes/assignments/:assignmentId/my-submission',
    gradeSubmission: '/api/v1/teacher/classes/assignments/submissions/:submissionId/grade',
    quota: '/api/v1/teacher/classes/quota',
    classReviews: '/api/v1/teacher/classes/admin/reviews',
    classReviewCount: '/api/v1/teacher/classes/admin/reviews/count',
    approveClassReview: '/api/v1/teacher/classes/admin/reviews/:id/approve',
    rejectClassReview: '/api/v1/teacher/classes/admin/reviews/:id/reject',
  },
}
