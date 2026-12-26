export type Locale = 'pt' | 'en';
export type ThemeMode = 'dark' | 'light';

export interface ShowcaseCardCopy {
  title: string;
  format: string;
  year: string;
  source: string;
  status: string;
  progress: string;
  score: string;
}

export interface HeroSlideCopy {
  id: 'dune' | 'severance' | 'frieren';
  title: string;
  formatKey: 'movie' | 'tv' | 'anime';
  formatLabel: string;
  year: string;
  score: string;
  progress: string;
  statusLabel: string;
  source: string;
  synopsis: string;
}

export interface CatalogPreviewCardCopy {
  id: string;
  title: string;
  formatKey: 'movie' | 'tv' | 'anime';
  formatLabel: string;
  year: string;
  score: string;
  progress: string;
  statusKey: 'completed' | 'watching' | 'planned';
  statusLabel: string;
  runtime: string;
  genres: string;
  credit: string;
  synopsis: string;
}

export interface RankedPreviewCopy {
  rank: string;
  title: string;
  formatKey: 'movie' | 'tv' | 'anime';
  formatLabel: string;
  score: string;
  progress: string;
  year: string;
}

export interface LandingPillarCopy {
  number: string;
  tag: string;
  title: string;
  description: string;
  footnote: string;
}

export interface LegalSectionCopy {
  title: string;
  body: string;
}

export interface Dictionary {
  common: {
    brandTagline: string;
    switchToLight: string;
    switchToDark: string;
    lightModeShort: string;
    darkModeShort: string;
    languageSwitchLabel: string;
    closeNotification: string;
    escapeKey: string;
    formats: {
      all: string;
      allShort: string;
      movie: string;
      movies: string;
      tv: string;
      tvPlural: string;
      anime: string;
    };
    statuses: {
      all: string;
      watching: string;
      completed: string;
      completedPlural: string;
      planned: string;
      plannedPlural: string;
      dropped: string;
      droppedPlural: string;
    };
    sorts: {
      recent: string;
      topScore: string;
      titleAsc: string;
    };
    views: {
      label: string;
      gallery: string;
      compact: string;
    };
    grid: {
      loadingMore: string;
      loadMore: string;
    };
    accountMenu: {
      triggerAria: string;
      menuAria: string;
      myLibrary: string;
      publicProfile: string;
      copyProfileLink: string;
      copied: string;
      accountSettings: string;
      signOut: string;
      signingOut: string;
    };
  };
  landing: {
    navSignIn: string;
    navRegister: string;
    navOpenLibrary: string;
    eyebrow: string;
    titleBefore: string;
    titleAccent: string;
    titleAfter: string;
    subtitle: string;
    ctaPrimaryGuest: string;
    ctaSecondaryGuest: string;
    ctaPrimaryAuth: string;
    ctaSecondaryAuthPrefix: string;
    metrics: {
      sourcesLabel: string;
      sourcesValue: string;
      engineLabel: string;
      engineValue: string;
      identityLabel: string;
      identityValue: string;
    };
    showcase: {
      handle: string;
      liveTag: string;
      avgBadge: string;
      episodesBadge: string;
      cards: readonly [
        ShowcaseCardCopy,
        ShowcaseCardCopy,
        ShowcaseCardCopy,
        ShowcaseCardCopy,
      ];
      histogramTitle: string;
      histogramMeta: string;
      reviewLabel: string;
      reviewWork: string;
      reviewQuote: string;
      footerMeta: string;
    };
    heroShowcase: {
      previousSlideAria: string;
      nextSlideAria: string;
      refreshBatchAria: string;
      selectSlideAriaPrefix: string;
      featuredLabel: string;
      trendingLabel: string;
      slides: readonly [HeroSlideCopy, HeroSlideCopy, HeroSlideCopy];
    };
    catalogSection: {
      title: string;
      rankingTitle: string;
      rankingSubtitle: string;
      tabsAria: string;
      detailsAriaPrefix: string;
      items: readonly [
        CatalogPreviewCardCopy,
        CatalogPreviewCardCopy,
        CatalogPreviewCardCopy,
        CatalogPreviewCardCopy,
        CatalogPreviewCardCopy,
        CatalogPreviewCardCopy,
      ];
      ranking: readonly [
        RankedPreviewCopy,
        RankedPreviewCopy,
        RankedPreviewCopy,
        RankedPreviewCopy,
        RankedPreviewCopy,
      ];
    };
    ticker: readonly string[];
    pillarsSection: {
      eyebrow: string;
      title: string;
      subtitle: string;
      bento: {
        searchQuery: string;
        optimisticBadge: string;
        virtualizedBadge: string;
        profileLiveBadge: string;
      };
      items: readonly [
        LandingPillarCopy,
        LandingPillarCopy,
        LandingPillarCopy,
        LandingPillarCopy,
      ];
    };
    finalCta: {
      eyebrow: string;
      title: string;
      subtitle: string;
      primaryGuest: string;
      secondaryGuest: string;
      primaryAuth: string;
    };
    footer: {
      tagline: string;
      stack: string;
      privacyLink: string;
      termsLink: string;
    };
  };
  auth: {
    backHome: string;
    panelEyebrow: string;
    panelTitleBefore: string;
    panelTitleAccent: string;
    panelTitleAfter: string;
    panelDescription: string;
    previewLabel: string;
    previewStats: string;
    posters: {
      firstTag: string;
      secondTag: string;
      thirdTag: string;
    };
    password: {
      showPasswordAria: string;
      hidePasswordAria: string;
      strengthLabel: string;
      strengthWeak: string;
      strengthFair: string;
      strengthGood: string;
      strengthStrong: string;
    };
    turnstile: {
      requiredError: string;
      loadError: string;
    };
    google: {
      continueButton: string;
      redirecting: string;
      divider: string;
      genericError: string;
    };
    legal: {
      agreementPrefix: string;
      termsLink: string;
      agreementConjunction: string;
      privacyLink: string;
      agreementSuffix: string;
    };
    login: {
      eyebrow: string;
      title: string;
      subtitle: string;
      emailLabel: string;
      emailPlaceholder: string;
      passwordLabel: string;
      passwordPlaceholder: string;
      forgotPasswordLink: string;
      submit: string;
      submitting: string;
      noAccount: string;
      createAccountLink: string;
      invalidCredentials: string;
      genericError: string;
    };
    register: {
      eyebrow: string;
      title: string;
      subtitle: string;
      nameLabel: string;
      namePlaceholder: string;
      usernameLabel: string;
      usernamePlaceholder: string;
      usernameHintPrefix: string;
      usernameHintSuffix: string;
      emailLabel: string;
      emailPlaceholder: string;
      passwordLabel: string;
      passwordPlaceholder: string;
      submit: string;
      submitting: string;
      hasAccount: string;
      signInLink: string;
      invalidUsername: string;
      shortPassword: string;
      createFailed: string;
      genericError: string;
    };
    forgotPassword: {
      eyebrow: string;
      title: string;
      subtitle: string;
      emailLabel: string;
      emailPlaceholder: string;
      submit: string;
      submitting: string;
      successTitle: string;
      successDescription: string;
      backToLogin: string;
      sendAnother: string;
      genericError: string;
    };
    resetPassword: {
      eyebrow: string;
      title: string;
      subtitle: string;
      newPasswordLabel: string;
      newPasswordPlaceholder: string;
      confirmPasswordLabel: string;
      confirmPasswordPlaceholder: string;
      submit: string;
      submitting: string;
      shortPasswordError: string;
      mismatchError: string;
      invalidLinkBadge: string;
      invalidLinkTitle: string;
      invalidLinkDescription: string;
      requestNewLink: string;
      successBadge: string;
      successTitle: string;
      successDescription: string;
      goToLogin: string;
      genericError: string;
    };
  };
  library: {
    workspaceBadge: string;
    sectionTitle: string;
    publicProfile: string;
    copyLink: string;
    copied: string;
    copyLinkAria: string;
    editProfile: string;
    accountSettings: string;
    mobileNav: {
      ariaLabel: string;
      library: string;
      search: string;
      profile: string;
      account: string;
    };
    statusSectionTitle: string;
    formatSectionTitle: string;
    quickSummaryTitle: string;
    episodesAccumulated: string;
    averageScoreLabel: string;
    signOut: string;
    signingOut: string;
    updating: string;
    filterPlaceholder: string;
    filterAria: string;
    typeFilterAria: string;
    sortAria: string;
    showingCountLabel: string;
    filtersButton: string;
    filtersSheetTitle: string;
    filtersApply: string;
    filtersReset: string;
    search: {
      placeholder: string;
      triggerPlaceholder: string;
      spotlightTitle: string;
      emptyTitle: string;
      emptyHint: string;
      quickTipsLabel: string;
      recommendationsTitle: string;
      recommendationsSubtitle: string;
      recommendationsRefresh: string;
      recommendationsRefreshAria: string;
      recommendationsSearchHint: string;
      inputAria: string;
      shortcutHint: string;
      searching: string;
      typeGroupAria: string;
      noResultsPrefix: string;
      noResultsSuffix: string;
      unifiedResultsLabel: string;
      closeSearch: string;
      noPoster: string;
      episodesShort: string;
      saved: string;
      saving: string;
      add: string;
      addActionShort: string;
      searchFailed: string;
      networkError: string;
    };
    card: {
      noPoster: string;
      readNoteAriaPrefix: string;
      viewDetailsAriaPrefix: string;
      openDetailsAriaPrefix: string;
      detailsTooltip: string;
      details: string;
      edit: string;
      hasReviewTooltip: string;
      reviewBadge: string;
      progressLabel: string;
      episodesShort: string;
      readReview: string;
      decrementAriaPrefix: string;
      incrementAriaPrefix: string;
      statusSelectAriaPrefix: string;
      scoreSelectAriaPrefix: string;
      scorePlaceholder: string;
    };
    empty: {
      libraryTitle: string;
      libraryHint: string;
      filteredTitle: string;
      filteredHint: string;
      ctaSearch: string;
    };
    messages: {
      copyFailed: string;
      loadMoreFailed: string;
      loadMoreNetworkError: string;
      filterFailed: string;
      filterNetworkError: string;
      addFailed: string;
      addNetworkError: string;
      updateFailed: string;
      updateRollbackNetworkError: string;
      deleteFailed: string;
      deleteRollbackNetworkError: string;
      signOutFailed: string;
      maxProgressPrefix: string;
      maxProgressSuffix: string;
      profileUpdated: string;
    };
  };
  detailModal: {
    closeAria: string;
    unitSingular: string;
    episodesPlural: string;
    openEndedEpisodes: string;
    updatedOn: string;
    statusLabel: string;
    progressLabel: string;
    maxLabel: string;
    completeButton: string;
    scoreLabel: string;
    clearScore: string;
    reviewLabel: string;
    reviewReadOnlyTitle: string;
    emptyReviewReadOnly: string;
    reviewPlaceholder: string;
    maxProgressErrorPrefix: string;
    maxProgressErrorSuffix: string;
    maxReviewErrorPrefix: string;
    maxReviewErrorSuffix: string;
    deleteButton: string;
    confirmDeleteQuestion: string;
    confirmDeleteYes: string;
    cancel: string;
    save: string;
    close: string;
    seasons: {
      sectionTitle: string;
      seasonSingular: string;
      seasonPlural: string;
      episodesShort: string;
      episodesLong: string;
      shortPrefix: string;
      episodeShort: string;
      completedBadge: string;
      seasonSelectLabel: string;
      episodeSelectLabel: string;
      expandList: string;
      collapseList: string;
      completeSeasonAriaPrefix: string;
      rewindSeasonAriaPrefix: string;
      completedSeasonAriaPrefix: string;
      loadingLabel: string;
    };
  };
  profileModal: {
    title: string;
    subtitle: string;
    securityTitle: string;
    securitySubtitle: string;
    dataTitle: string;
    dataSubtitle: string;
    closeAria: string;
    visibleAt: string;
    nameLabel: string;
    namePlaceholder: string;
    avatarLabel: string;
    clearAvatar: string;
    avatarPlaceholder: string;
    avatarPreviewError: string;
    avatarHint: string;
    publicUrlNotePrefix: string;
    publicUrlNoteSuffix: string;
    nameEmptyError: string;
    nameTooLongError: string;
    avatarTooLongError: string;
    avatarProtocolError: string;
    saveFailed: string;
    networkError: string;
    cancel: string;
    save: string;
    saving: string;
    tabs: {
      ariaLabel: string;
      profile: string;
      security: string;
      data: string;
    };
    bio: {
      label: string;
      placeholder: string;
      hint: string;
      previewEmpty: string;
      tooLongError: string;
    };
    security: {
      changePasswordTitle: string;
      changePasswordSubtitle: string;
      currentPasswordLabel: string;
      currentPasswordPlaceholder: string;
      newPasswordLabel: string;
      newPasswordPlaceholder: string;
      confirmPasswordLabel: string;
      confirmPasswordPlaceholder: string;
      updatePasswordButton: string;
      updatingPassword: string;
      passwordUpdatedSuccess: string;
      passwordShortError: string;
      passwordMismatchError: string;
      passwordSameError: string;
      passwordUpdateFailed: string;
      dangerZoneTitle: string;
      dangerZoneDescription: string;
      deletePasswordLabel: string;
      deletePasswordPlaceholder: string;
      deleteAccountButton: string;
      deletingAccount: string;
      deletePasswordRequired: string;
      deleteAccountFailed: string;
      googleManagedTitle: string;
      googleManagedDescription: string;
      deleteUsernameLabel: string;
      deleteUsernameHintPrefix: string;
      deleteUsernameHintSuffix: string;
      deleteUsernamePlaceholder: string;
      deleteUsernameMismatch: string;
      deleteSessionExpiredError: string;
    };
    dataTab: {
      title: string;
      description: string;
      jsonTitle: string;
      jsonDescription: string;
      exportJsonButton: string;
      csvTitle: string;
      csvDescription: string;
      exportCsvButton: string;
      downloading: string;
      exportSuccess: string;
      exportFailed: string;
      privacyFootnote: string;
    };
  };
  publicProfile: {
    badge: string;
    librarySectionTitle: string;
    editOwnLibrary: string;
    myLibrary: string;
    signIn: string;
    register: string;
    yourProfileBadge: string;
    memberSince: string;
    copyLink: string;
    copied: string;
    highlights: {
      eyebrow: string;
      title: string;
      subtitle: string;
      openAriaPrefix: string;
      noPoster: string;
    };
    stats: {
      sectionAria: string;
      totalTitles: string;
      inUnifiedLibrary: string;
      completed: string;
      ofTotal: string;
      episodesWatched: string;
      accumulatedProgress: string;
      averageScore: string;
      ratedSingular: string;
      ratedPlural: string;
      byFormatTitle: string;
      titlesCountSingular: string;
      titlesCountLabel: string;
      byStatusTitle: string;
      scoreDistTitle: string;
      ratingsCountSingular: string;
      ratingsCountLabel: string;
      histogramAria: string;
      scoreTooltipLabel: string;
      titleSingular: string;
      titlePlural: string;
    };
    section: {
      tabsAria: string;
      filterPlaceholder: string;
      filterAria: string;
      typeAria: string;
      sortAria: string;
      refreshError: string;
      networkError: string;
      loadMoreError: string;
      emptyProfileTitle: string;
      emptyProfileHint: string;
      emptyFilterTitle: string;
      emptyFilterHint: string;
    };
    notFound: {
      goToLibrary: string;
      badge: string;
      title: string;
      descriptionBefore: string;
      descriptionAfter: string;
      backHome: string;
      createAccount: string;
    };
  };
  systemPages: {
    notFound: {
      badge: string;
      title: string;
      description: string;
      backHome: string;
      openLibrary: string;
    };
    error: {
      badge: string;
      title: string;
      description: string;
      retryButton: string;
      backHome: string;
    };
  };
  legal: {
    backHome: string;
    openLibrary: string;
    lastUpdatedLabel: string;
    tocTitle: string;
    tocToggleAria: string;
    privacy: {
      badge: string;
      title: string;
      intro: string;
      sections: readonly [
        LegalSectionCopy,
        LegalSectionCopy,
        LegalSectionCopy,
        LegalSectionCopy,
        LegalSectionCopy,
      ];
    };
    terms: {
      badge: string;
      title: string;
      intro: string;
      sections: readonly [
        LegalSectionCopy,
        LegalSectionCopy,
        LegalSectionCopy,
        LegalSectionCopy,
        LegalSectionCopy,
      ];
    };
  };
}
