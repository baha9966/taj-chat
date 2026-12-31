import type { Language } from '../types';

export interface TranslationDict {
  appName: string;
  tagline: string;
  loginTab: string;
  registerTab: string;
  usernameLabel: string;
  usernamePlaceholder: string;
  loginIdentifierLabel: string;
  loginIdentifierPlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  phoneHint: string;
  displayNameLabel: string;
  displayNamePlaceholder: string;
  bioLabel: string;
  bioPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  loginButton: string;
  registerButton: string;
  forgotPasswordLink: string;
  resetTitle: string;
  resetStep1Hint: string;
  sendCodeButton: string;
  codeSentNotice: string;
  smsCodeLabel: string;
  smsCodePlaceholder: string;
  verifyCodeButton: string;
  resendCodeButton: string;
  resendInSeconds: string;
  devSmsPreviewTitle: string;
  newPasswordLabel: string;
  confirmPasswordLabel: string;
  saveNewPasswordButton: string;
  passwordChangedSuccess: string;
  backToLogin: string;
  attemptsLeftLabel: string;
  secondsShort: string;
  authTip: string;
  chatsTab: string;
  contactsTab: string;
  profileTab: string;
  searchChatsPlaceholder: string;
  searchContactsPlaceholder: string;
  newChatButton: string;
  savedMessagesTitle: string;
  savedMessagesSubtitle: string;
  noChatsTitle: string;
  noChatsSubtitle: string;
  noContactsTitle: string;
  noContactsSubtitle: string;
  selectChatTitle: string;
  selectChatSubtitle: string;
  online: string;
  offline: string;
  lastSeenRecently: string;
  typing: string;
  typingOne: string;
  typingTwo: string;
  typingMany: string;
  membersCount: string;
  messagePlaceholder: string;
  sendPhoto: string;
  recordVoice: string;
  stopRecording: string;
  cancelRecording: string;
  recordingVoice: string;
  voiceMessage: string;
  photoMessage: string;
  noMessagesYet: string;
  startConversationHint: string;
  deleteMessage: string;
  newChatModalTitle: string;
  directChatMode: string;
  groupChatMode: string;
  groupNameLabel: string;
  groupNamePlaceholder: string;
  selectParticipants: string;
  createGroupButton: string;
  cancelButton: string;
  profileTitle: string;
  editProfile: string;
  saveChanges: string;
  profileSaved: string;
  changePhoto: string;
  languageLabel: string;
  russianName: string;
  tajikName: string;
  englishName: string;
  chineseName: string;
  logoutButton: string;
  accountInfo: string;
  allowFindByPhoneLabel: string;
  allowFindByPhoneHint: string;
  bindPhoneButton: string;
  phoneVerifiedBadge: string;
  phoneBindSuccess: string;
  missingPhoneBanner: string;
  addPhoneAction: string;
  dbReadyNote: string;
  micPermissionError: string;
  uploadError: string;
  photoCaptionPlaceholder: string;
  sendAsFileAction: string;
  originalQualityBadge: string;
  openOriginalAction: string;
  downloadOriginalAction: string;
  fileTooLargeError: string;
  unsupportedFileTypeError: string;
  fileEmptyError: string;
  fileMessageLabel: string;
  fileCaptionPlaceholder: string;
  attachMenuLabel: string;
  geolocationAction: string;
  geolocationModalTitle: string;
  geolocationLoading: string;
  geolocationAddressLoading: string;
  geolocationAddressUnknown: string;
  geolocationCoordinatesLabel: string;
  geolocationAccuracyLabel: string;
  geolocationConfirmSend: string;
  geolocationPermissionDenied: string;
  geolocationUnavailable: string;
  geolocationTimeout: string;
  locationMessageLabel: string;
  openOnMapAction: string;
  geolocationCaptionPlaceholder: string;
  sendButton: string;
  closeButton: string;
  backButton: string;
  today: string;
  yesterday: string;
  startChatAction: string;
  addToContactsAction: string;
  inContactsBadge: string;
  savedContactsSectionTitle: string;
  otherUsersSectionTitle: string;
  addContactButton: string;
  addContactModalSubtitle: string;
  refreshContactsAction: string;
  noSavedContactsHint: string;
  showAllContactsAction: string;
  phoneNotFoundTitle: string;
  phoneSearchSectionTitle: string;
  phoneSearchRegistered: string;
  phoneSearchYourNumber: string;
  phoneSearchNotRegistered: string;
  phoneSearchEnterMore: string;
  phoneSearchOpenChat: string;
  inviteToTajChatButton: string;
  inviteShareText: string;
  inviteCopiedNotice: string;
  shareInviteTitle: string;
  copyInviteButton: string;
  chatSettingsTitle: string;
  hideChatAction: string;
  hideChatConfirmMessage: string;
  hiddenChatsTitle: string;
  hiddenChatsSubtitle: string;
  noHiddenChats: string;
  unhideChatAction: string;
  translateBarTitle: string;
  autoTranslateToggle: string;
  translationTargetLabel: string;
  translationPrefix: string;
  translatingStatus: string;
  translationFailed: string;
  translationNotConfigured: string;
  translationTemporarilyUnavailable: string;
  translateAction: string;
  speakTranslationAction: string;
  stopSpeakingAction: string;
  speakingLoadingStatus: string;
  ttsUnavailableNotice: string;
  blockedContactStatus: string;
  blockContactAction: string;
  unblockContactAction: string;
  blockConfirmMessage: string;
  unblockConfirmMessage: string;
  blockedComposerNotice: string;
  directoryContactLabel: string;
  callVoiceButton: string;
  callVideoButton: string;
  callingStatus: string;
  incomingVoiceCall: string;
  incomingVideoCall: string;
  acceptCall: string;
  declineCall: string;
  cancelCall: string;
  endCall: string;
  muteMic: string;
  unmuteMic: string;
  disableCamera: string;
  enableCamera: string;
  switchCamera: string;
  speakerphone: string;
  videoEffectsButton: string;
  videoEffectsTitle: string;
  effectNone: string;
  effectBlur: string;
  effectGrayscale: string;
  effectSepia: string;
  effectMirror: string;
  disableEffectButton: string;
  callNoAnswer: string;
  callUserOffline: string;
  callUserBusy: string;
  callRejected: string;
  callEnded: string;
  callConnecting: string;
  callPermissionTitle: string;
  callPermissionBodyMic: string;
  callPermissionBodyCamMic: string;
  callPermissionHttpsHint: string;
  callPermissionSteps: string;
  tryAgainButton: string;
  callHistoryVoice: string;
  callHistoryVideo: string;
  callHistoryMissed: string;
  minShort: string;
  secShort: string;
  emojiButtonLabel: string;
  emojiSearchPlaceholder: string;
  emojiNoResults: string;
  emojiRecentEmpty: string;
  addReactionLabel: string;
  moreReactionsLabel: string;
  callsTab: string;
  noCallsTitle: string;
  noCallsSubtitle: string;
  callOutgoing: string;
  callIncoming: string;
  themeLabel: string;
  themeDark: string;
  themeLight: string;
  msgStatusSent: string;
  msgStatusDelivered: string;
  msgStatusRead: string;
  notifPromptTitle: string;
  notifPromptBody: string;
  notifEnableButton: string;
  notifLaterButton: string;
  notificationsTitle: string;
  notifMessagesLabel: string;
  notifCallsLabel: string;
  notifSoundLabel: string;
  notifShowTextLabel: string;
  notifShowTextHint: string;
  notifActiveBadge: string;
  notifEnableNow: string;
  notifDeniedHint: string;
  notifUnsupportedNote: string;
  installSectionTitle: string;
  installSectionHint: string;
  installAppButton: string;
  installInstalledBadge: string;
  installIosHint: string;
  installIosSteps: string;
  installModalTitle: string;
  installModalAndroidSteps: string;
  installModalDesktopSteps: string;
  installModalOpenInBrowserNote: string;
  replyAction: string;
  replyingToLabel: string;
  replyPhotoLabel: string;
  replyVoiceLabel: string;
  replyFileLabel: string;
  replyLocationLabel: string;
  editMessageAction: string;
  editingMessageLabel: string;
  editedBadge: string;
  saveEditButton: string;
  forwardAction: string;
  forwardModalTitle: string;
  forwardSelectChatsHint: string;
  forwardedFromLabel: string;
  forwardConfirmButton: string;
  forwardedNotice: string;
  searchInChatPlaceholder: string;
  searchInChatLabel: string;
  searchNoMatches: string;
  pinMessageAction: string;
  unpinMessageAction: string;
  pinnedMessageLabel: string;
  pinChatAction: string;
  unpinChatAction: string;
  chatActionPinContact: string;
  chatActionUnpinContact: string;
  chatActionHide: string;
  chatActionForward: string;
  chatActionReply: string;
  chatActionDelete: string;
  chatActionCopied: string;
  documentMessageLabel: string;
  transcribeVoiceAction: string;
  transcribingVoiceStatus: string;
  voiceTranscriptLabel: string;
  voiceTranscriptEmpty: string;
  transcribeUnavailableNotice: string;
  groupManageTitle: string;
  groupTitleLabel: string;
  saveGroupTitleButton: string;
  addMembersAction: string;
  addMembersModalTitle: string;
  removeMemberAction: string;
  leaveGroupAction: string;
  leaveGroupConfirm: string;
  groupCreatorBadge: string;
  groupInvitePrivacyError: string;
  noAvailableMembers: string;
  privacySettingsTitle: string;
  privacyShowLastSeenLabel: string;
  privacyAllowCallsLabel: string;
  privacyAllowGroupInvitesLabel: string;
  privacyEveryone: string;
  privacyContacts: string;
  privacyNobody: string;
  appearanceSettingsTitle: string;
  wallpaperLabel: string;
  wallpaperDefault: string;
  wallpaperAurora: string;
  wallpaperMidnight: string;
  wallpaperEmerald: string;
  wallpaperWarm: string;
  fontSizeLabel: string;
  fontSizeSmall: string;
  fontSizeMedium: string;
  fontSizeLarge: string;
  showWatermarkLabel: string;
  showWatermarkHint: string;
  folderAll: string;
  folderDirect: string;
  folderGroups: string;
  folderUnread: string;
  muteChatAction: string;
  unmuteChatAction: string;
  chatMutedBadge: string;
  pollAction: string;
  createPollTitle: string;
  pollQuestionLabel: string;
  pollQuestionPlaceholder: string;
  pollOptionsLabel: string;
  pollOptionPlaceholder: string;
  pollAddOption: string;
  pollMultiChoiceLabel: string;
  pollCreateButton: string;
  pollVotesCount: string;
  pollMessageLabel: string;
  disappearingTitle: string;
  disappearingOff: string;
  disappearing24h: string;
  disappearing7d: string;
  disappearingNotice: string;
  shareScreenAction: string;
  stopScreenShareAction: string;
  screenSharingBadge: string;
  groupCallVoiceButton: string;
  groupCallVideoButton: string;
  groupCallTitle: string;
  groupCallJoinButton: string;
  groupCallLeaveButton: string;
  groupCallActiveBanner: string;
  groupCallParticipantsCount: string;
  incomingGroupCall: string;
  storiesTitle: string;
  myStoryLabel: string;
  addStoryButton: string;
  storyTextTab: string;
  storyPhotoTab: string;
  storyTextPlaceholder: string;
  storyPublishButton: string;
  storyEmptyHint: string;
  storyViewedBy: string;
  deleteStoryAction: string;
  storyJustNow: string;
  pinLockTitle: string;
  pinLockHint: string;
  pinEnableButton: string;
  pinChangeButton: string;
  pinDisableButton: string;
  pinEnterTitle: string;
  pinSetNewTitle: string;
  pinConfirmTitle: string;
  pinWrongCode: string;
  pinMismatch: string;
  pinEnabledBadge: string;
  lockAppNowButton: string;
  pinDisabledNotice: string;
  appIconTitle: string;
  appIconSubtitle: string;
  appIconDefault: string;
  appIconVariant1: string;
  appIconVariant2: string;
  appIconVariant3: string;
  appIconVariant4: string;
  appIconVariant5: string;
  appIconVariant6: string;
  appIconVariant7: string;
  cloudSyncTitle: string;
  cloudSyncHint: string;
  cloudSyncConnectButton: string;
  cloudSyncNowButton: string;
  cloudSyncRestoreButton: string;
  cloudSyncDisconnectButton: string;
  cloudSyncSavedNotice: string;
  cloudSyncRestoredNotice: string;
  cloudSyncEmptyNotice: string;
  cloudSyncErrorNotice: string;
  accountSecurityTitle: string;
  accountSecurityHint: string;
  changePasswordButton: string;
  currentPasswordLabel: string;
  accountNewPasswordLabel: string;
  confirmNewPasswordLabel: string;
  accountSavePasswordButton: string;
  passwordUpdatedNotice: string;
  logoutOtherSessionsButton: string;
  logoutOtherSessionsNotice: string;
  channelChatMode: string;
  createChannelButton: string;
  channelNamePlaceholder: string;
  channelBadge: string;
  channelReadOnlyNotice: string;
  channelSubscribersCount: string;
  channelPostForbiddenError: string;
  adminBadge: string;
  promoteAdminAction: string;
  demoteAdminAction: string;
  onlyAdminsEditToggle: string;
  onlyAdminsInviteToggle: string;
  sharedMediaButton: string;
  sharedMediaTitle: string;
  mediaTabVisual: string;
  mediaTabVoice: string;
  mediaTabFiles: string;
  mediaTabLinks: string;
  mediaTabEmpty: string;
  scheduleSendButton: string;
  scheduledModalTitle: string;
  scheduleDateTimeLabel: string;
  scheduleConfirmButton: string;
  scheduledEmpty: string;
  schedulePreset15m: string;
  schedulePreset1h: string;
  schedulePresetTomorrow: string;
  scheduledAddedNotice: string;
  scheduledInvalidTimeNotice: string;
  emojiTabLabel: string;
  stickerTabLabel: string;
  gifTabLabel: string;
  stickerMessageLabel: string;
  createStickerButton: string;
  createStickerTitle: string;
  myStickersSection: string;
  stickerChoosePhoto: string;
  stickerChangePhoto: string;
  stickerRemovePhoto: string;
  stickerShapeLabel: string;
  stickerShapeSquare: string;
  stickerShapeCircle: string;
  stickerShapeHeart: string;
  stickerShapeStar: string;
  stickerRemoveBgLabel: string;
  stickerBgToleranceLabel: string;
  stickerOutlineLabel: string;
  stickerOutlineWhite: string;
  stickerOutlinePurple: string;
  stickerOutlineNone: string;
  stickerTextPlaceholder: string;
  stickerLabelPlaceholder: string;
  stickerZoomLabel: string;
  stickerDragHint: string;
  stickerSaveAction: string;
  stickerSaveAndSendAction: string;
  stickerLimitError: string;
  deleteCustomStickerLabel: string;
  stickerChooseVideo: string;
  stickerRemoveVideo: string;
  stickerVideoTrimLabel: string;
  stickerVideoStartLabel: string;
  stickerVideoDurationLabel: string;
  stickerVideoRendering: string;
  stickerVideoUnsupportedError: string;
  stickerVideoTooShortHint: string;
  aiSummaryButton: string;
  aiSummaryTitle: string;
  aiSummaryRecentTab: string;
  aiSummaryUnreadTab: string;
  aiSummaryLoading: string;
  aiSummaryUnavailable: string;
  aiSummaryEmpty: string;
  aiSummaryMessagesCount: string;
  exportChatTitle: string;
  exportChatTxtButton: string;
  exportChatJsonButton: string;
  biometricTitle: string;
  biometricHint: string;
  biometricEnableButton: string;
  biometricDisableButton: string;
  biometricUnlockButton: string;
  biometricEnabledBadge: string;
  biometricUnavailableNotice: string;
  biometricFailedNotice: string;
  legalSectionTitle: string;
  privacyPolicyLink: string;
  termsOfServiceLink: string;
  offerLink: string;
  deleteAccountLink: string;
  deleteAccountTitle: string;
  deleteAccountHint: string;
  deleteAccountButton: string;
  deleteAccountConfirmHint: string;
  deleteAccountPasswordPlaceholder: string;
  deleteAccountSuccess: string;
  backToAppButton: string;
  copyPublicUrlButton: string;
  releaseUrlsLabel: string;
  recordVideoNote: string;
  videoNoteMessage: string;
  replyVideoNoteLabel: string;
  videoNoteRecordingHint: string;
  videoNoteFlipCamera: string;
  videoNoteCamPermissionError: string;
  videoNoteUnsupportedError: string;
  folderArchive: string;
  archiveChatAction: string;
  unarchiveChatAction: string;
  archiveChatConfirmMessage: string;
  archivedChatsEmpty: string;
  blockedListTitle: string;
  blockedListHint: string;
  blockedListEmpty: string;
  activeSessionsTitle: string;
  activeSessionsHint: string;
  sessionCurrentBadge: string;
  terminateSessionAction: string;
  sessionTerminatedNotice: string;
  sessionLastActiveLabel: string;
  helpFeedbackTitle: string;
  helpFeedbackHint: string;
  helpFeedbackOpenButton: string;
  helpFaqTab: string;
  helpFeedbackTab: string;
  faq1Q: string;
  faq1A: string;
  faq2Q: string;
  faq2A: string;
  faq3Q: string;
  faq3A: string;
  faq4Q: string;
  faq4A: string;
  faq5Q: string;
  faq5A: string;
  feedbackCategoryLabel: string;
  feedbackCatBug: string;
  feedbackCatIdea: string;
  feedbackCatQuestion: string;
  feedbackCatOther: string;
  feedbackSubjectLabel: string;
  feedbackSubjectPlaceholder: string;
  feedbackMessageLabel: string;
  feedbackMessagePlaceholder: string;
  feedbackRatingLabel: string;
  feedbackSubmitButton: string;
  feedbackSubmittedNotice: string;
  feedbackHistoryTitle: string;
  feedbackSupportEmailLabel: string;
  offlineBannerTitle: string;
  offlineBannerHint: string;
  onlineRestoredNotice: string;
  pwaUpdateTitle: string;
  pwaUpdateHint: string;
  pwaUpdateButton: string;
  pwaUpdateAppAction: string;
  pwaCheckUpdateButton: string;
  pwaCheckingUpdateNotice: string;
  pwaUpToDateNotice: string;
  pwaOfflineSendError: string;
  qrInviteTitle: string;
  myQrCodeTitle: string;
  myQrCodeHint: string;
  myQrOpenButton: string;
  groupInviteTitle: string;
  groupInviteHint: string;
  qrOpenButton: string;
  generateInviteButton: string;
  resetInviteButton: string;
  revokeInviteButton: string;
  copyLinkButton: string;
  linkCopiedNotice: string;
  joinGroupTitle: string;
  joinGroupAction: string;
  joinMembersCount: string;
  inviteInvalidNotice: string;
  openProfileAction: string;
  globalSearchMessagesTitle: string;
  globalSearchNoMessages: string;
  globalSearchMinChars: string;
  mentionTitle: string;
  mentionAllEmpty: string;
  photoEditorTitle: string;
  photoRotateAction: string;
  photoCropOriginal: string;
  photoCropSquare: string;
  photoCrop43: string;
  photoCrop169: string;
  photoDrawMode: string;
  photoTextMode: string;
  photoTextPlaceholder: string;
  photoUndoAction: string;
  photoQualityStandard: string;
  photoQualityCompact: string;
  photoEstimatedSize: string;
  photoSendAction: string;
  offlineQueuedBadge: string;
  offlineQueueSending: string;
  offlineQueueFailed: string;
  retrySendAction: string;
  viewOnceToggle: string;
  viewOncePhotoLabel: string;
  viewOnceVideoLabel: string;
  viewOnceTapToOpen: string;
  viewOnceOpenedLabel: string;
  viewOnceModalHint: string;
  folderLocked: string;
  lockChatAction: string;
  unlockChatAction: string;
  lockedChatsHint: string;
  lockedChatsEmpty: string;
  lockedSetupPinHint: string;
  starredMessagesTitle: string;
  starMessageAction: string;
  unstarMessageAction: string;
  starredEmpty: string;
  jumpToMessageAction: string;
  privacyReadReceiptsLabel: string;
  privacyReadReceiptsHint: string;
  privacyShowAvatarLabel: string;
  privacyShowBioLabel: string;
  broadcastsTitle: string;
  broadcastNewButton: string;
  broadcastListNamePlaceholder: string;
  broadcastRecipientsLabel: string;
  broadcastSendPlaceholder: string;
  broadcastSendButton: string;
  broadcastSentNotice: string;
  broadcastEmpty: string;
  contactCardAction: string;
  contactCardMessageLabel: string;
  selectContactTitle: string;
  writeMessageAction: string;
  liveLocationModeNow: string;
  liveLocationMode15m: string;
  liveLocationMode1h: string;
  liveLocationBadge: string;
  liveLocationStopAction: string;
  liveLocationStoppedBadge: string;
  liveLocationSharingBanner: string;
  storyVideoTab: string;
  storyVideoHint: string;
  discoverTitle: string;
  channelsCatalogTab: string;
  communitiesTab: string;
  publicChannelToggle: string;
  channelDescriptionLabel: string;
  channelDescriptionPlaceholder: string;
  subscribeChannelAction: string;
  subscribedBadge: string;
  communityCreateButton: string;
  communityNamePlaceholder: string;
  communityJoinAction: string;
  communityAddGroupAction: string;
  communityMembersCount: string;
  communityGroupsCount: string;
  discoverEmpty: string;
  qrLoginTab: string;
  qrLoginTitle: string;
  qrLoginHint: string;
  qrLoginRefreshing: string;
  qrFindTab: string;
  qrFindTitle: string;
  qrFindHint: string;
  qrStartCameraButton: string;
  qrStopCameraButton: string;
  qrUploadPhotoButton: string;
  qrPastePlaceholder: string;
  qrFindButton: string;
  qrNotRecognizedError: string;
  qrCameraDeniedError: string;
  qrWrongDeviceLinkHint: string;
  qrContactNotFoundError: string;
  qrLoginToChatHint: string;
  qrLoginAndOpenButton: string;
  qrRegisterAndOpenButton: string;
  qrPendingBanner: string;
  linkDeviceButton: string;
  linkDeviceHint: string;
  linkDeviceInputPlaceholder: string;
  linkDeviceConfirmButton: string;
  linkDeviceSuccessNotice: string;
  linkDeviceScanCamera: string;
  linkDeviceErrorNotice: string;
  businessTitle: string;
  businessHint: string;
  businessEnableToggle: string;
  businessCategoryLabel: string;
  businessAddressLabel: string;
  businessHoursLabel: string;
  businessGreetingLabel: string;
  businessAwayToggle: string;
  businessAwayLabel: string;
  businessQuickRepliesTitle: string;
  businessShortcutPlaceholder: string;
  businessReplyTextPlaceholder: string;
  businessAddQuickReply: string;
  businessCatalogTitle: string;
  businessItemTitlePlaceholder: string;
  businessItemPricePlaceholder: string;
  businessItemDescPlaceholder: string;
  businessAddCatalogItem: string;
  businessSavedNotice: string;
  businessViewProfileAction: string;
  businessAutoReplyBadge: string;
  businessCatalogOrderAction: string;
  businessBadge: string;
  linkedDevicesTitle: string;
  linkedDevicesSubtitle: string;
  linkedDevicesEmpty: string;
  unlinkDeviceAction: string;
  linkDeviceApproveTitle: string;
  linkDeviceApproveConfirm: string;
  copyCodeButton: string;
  codeCopiedNotice: string;
  crossAppShareTitle: string;
  crossAppShareHint: string;
  personalLinkLabel: string;
  appLinkLabel: string;
  notifAndSoundsTitle: string;
  notifInAppBannerLabel: string;
  notifSendSoundsLabel: string;
  notifVibrationLabel: string;
  notifSoundToneLabel: string;
  notifNewMessageFallback: string;
  testNotificationButton: string;
  testNotificationSentNotice: string;
  secondaryPhoneLabel: string;
  secondaryPhonePlaceholder: string;
  saveSecondaryPhoneButton: string;
  secondaryPhoneSavedNotice: string;
  addContactFindTab: string;
  addContactByPhonesTab: string;
  contactNameLabel: string;
  contactNamePlaceholder: string;
  phone1Label: string;
  phone2Label: string;
  savePhoneContactButton: string;
  phoneBookContactsTitle: string;
  inTajChatBadge: string;
  notInTajChatBadge: string;
  deleteContactAction: string;
  addWithTwoPhonesButton: string;
  weatherOnlineLabel: string;
  weatherLoading: string;
  weatherError: string;
  weatherRetry: string;
  weatherFeelsLike: string;
  weatherHumidity: string;
  weatherWind: string;
  weatherWindUnit: string;
  weatherForecastTitle: string;
  weatherTodayLabel: string;
  weatherTomorrowLabel: string;
  weatherMyLocationBtn: string;
  weatherSearchPlaceholder: string;
  weatherQuickCitiesLabel: string;
  weatherGeoDenied: string;
  weatherSearchEmpty: string;
  weatherUpdatedNow: string;
  birthdayLabel: string;
  birthdaysTitle: string;
  birthdaysSubtitle: string;
  birthdaysTodaySection: string;
  birthdaysUpcomingSection: string;
  birthdaysAllSavedSection: string;
  birthdaysEmptyToday: string;
  birthdaysEmptyUpcoming: string;
  birthdaysMyBirthdayTitle: string;
  birthdaysMyBirthdayHint: string;
  birthdaysHappyOwnBanner: string;
  birthdaysTodayBannerPrefix: string;
  birthdaysCongratulateAction: string;
  birthdaysComposeTitle: string;
  birthdaysTemplateLabel: string;
  birthdaysTemplate1: string;
  birthdaysTemplate2: string;
  birthdaysTemplate3: string;
  birthdaysCustomPlaceholder: string;
  birthdaysIncludeStickerLabel: string;
  birthdaysSendGreetingButton: string;
  birthdaysGreetingSentNotice: string;
  birthdaysAddLocalTitle: string;
  birthdaysSelectContactPlaceholder: string;
  birthdaysSaveLocalButton: string;
  birthdaysRemoveLocalAction: string;
  birthdaysTurnsAge: string;
  birthdaysInDays: string;
  birthdaysTodayBadge: string;
  birthdaysTomorrowBadge: string;
  birthdaysSavedNotice: string;
  weatherPickCityLabel: string;
  birthdaysAppCongratsTitle: string;
  birthdaysAppCongratsBody: string;
  birthdaysAppCongratsThanks: string;
  birthdaysTodayFriendShort: string;
  soundTones: {
    taj: string;
    pulse: string;
    chime: string;
    soft: string;
    melody: string;
  };
  emojiCategories: {
    recent: string;
    digits: string;
    smileys: string;
    gestures: string;
    hearts: string;
    animals: string;
    food: string;
    travel: string;
    objects: string;
  };
  errors: {
    INVALID_USERNAME: string;
    INVALID_DISPLAY_NAME: string;
    INVALID_BIRTHDAY: string;
    OFFER_REQUIRED: string;
    INVALID_PHONE: string;
    PHONE_TAKEN: string;
    INVALID_PASSWORD: string;
    INVALID_CURRENT_PASSWORD: string;
    PASSWORDS_MISMATCH: string;
    INVALID_CODE: string;
    CODE_EXPIRED: string;
    CODE_INVALIDATED: string;
    CODE_NOT_FOUND: string;
    COOLDOWN_ACTIVE: string;
    RATE_LIMIT_EXCEEDED: string;
    RATE_LIMITED_LOGIN: string;
    RESET_SESSION_EXPIRED: string;
    USERNAME_TAKEN: string;
    INVALID_CREDENTIALS: string;
    MISSING_CREDENTIALS: string;
    SMS_DELIVERY_FAILED: string;
    NETWORK_ERROR: string;
    GENERIC: string;
  };
}

export const translations: Record<Language, TranslationDict> = {
  ru: {
    appName: 'Taj Chat',
    tagline: 'Многоязычный мессенджер для быстрого общения.',
    loginTab: 'Вход',
    registerTab: 'Регистрация',
    usernameLabel: 'Имя пользователя (@username)',
    usernamePlaceholder: 'например, alisher_tj',
    loginIdentifierLabel: 'Логин или номер телефона',
    loginIdentifierPlaceholder: '@alisher_tj или +992 900 00 00 00',
    phoneLabel: 'Номер телефона',
    phonePlaceholder: '+992 900 00 00 00',
    phoneHint: 'Номер скрыт от других и используется для входа, восстановления и точного поиска.',
    displayNameLabel: 'Ваше имя',
    displayNamePlaceholder: 'Алишер Назаров',
    bioLabel: 'О себе',
    bioPlaceholder: 'Город, интересы или статус',
    passwordLabel: 'Пароль',
    passwordPlaceholder: 'Минимум 6 символов',
    loginButton: 'Войти в аккаунт',
    registerButton: 'Создать аккаунт',
    forgotPasswordLink: 'Забыли пароль?',
    resetTitle: 'Восстановление пароля',
    resetStep1Hint: 'Введите номер телефона, привязанный к аккаунту. Мы отправим 6-значный SMS-код.',
    sendCodeButton: 'Отправить код',
    codeSentNotice: 'Если номер зарегистрирован, код отправлен (действует 5 минут).',
    smsCodeLabel: 'Код из SMS (6 цифр)',
    smsCodePlaceholder: '000000',
    verifyCodeButton: 'Подтвердить код',
    resendCodeButton: 'Отправить код ещё раз',
    resendInSeconds: 'Повторно через',
    devSmsPreviewTitle: 'Тестовый SMS-код (режим разработки)',
    newPasswordLabel: 'Новый пароль',
    confirmPasswordLabel: 'Повторите новый пароль',
    saveNewPasswordButton: 'Сохранить новый пароль',
    passwordChangedSuccess: 'Пароль изменён',
    backToLogin: 'Вернуться ко входу',
    attemptsLeftLabel: 'Осталось попыток:',
    secondsShort: 'с',
    authTip: 'Чтобы проверить переписку в реальном времени, откройте ещё одну вкладку и войдите под вторым аккаунтом.',
    chatsTab: 'Чаты',
    contactsTab: 'Контакты',
    profileTab: 'Профиль',
    searchChatsPlaceholder: 'Поиск по чатам или номеру...',
    searchContactsPlaceholder: 'Имя, @username или телефон...',
    newChatButton: 'Новый чат',
    savedMessagesTitle: 'Избранное',
    savedMessagesSubtitle: 'Личные заметки и медиафайлы',
    noChatsTitle: 'У вас пока нет чатов',
    noChatsSubtitle: 'Найдите контакт во вкладке «Контакты» или создайте новый чат.',
    noContactsTitle: 'Контакты не найдены',
    noContactsSubtitle: 'Попробуйте изменить поисковый запрос.',
    selectChatTitle: 'Выберите чат',
    selectChatSubtitle: 'Отправляйте сообщения, фотографии и голосовые заметки в реальном времени.',
    online: 'в сети',
    offline: 'не в сети',
    lastSeenRecently: 'был(а) недавно',
    typing: 'печатает...',
    typingOne: '{a} печатает...',
    typingTwo: '{a} и {b} печатают...',
    typingMany: '{a}, {b} и ещё {count} печатают...',
    membersCount: 'участников',
    messagePlaceholder: 'Написать сообщение...',
    sendPhoto: 'Отправить фото',
    recordVoice: 'Записать голосовое сообщение',
    stopRecording: 'Отправить голосовое',
    cancelRecording: 'Отменить запись',
    recordingVoice: 'Запись голоса',
    voiceMessage: 'Голосовое сообщение',
    photoMessage: 'Фотография',
    noMessagesYet: 'Сообщений пока нет',
    startConversationHint: 'Напишите первое сообщение, отправьте фото или запишите голос.',
    deleteMessage: 'Удалить',
    newChatModalTitle: 'Создать чат',
    directChatMode: 'Личный чат',
    groupChatMode: 'Групповой чат',
    groupNameLabel: 'Название группы',
    groupNamePlaceholder: 'Например: Друзья из Душанбе',
    selectParticipants: 'Выберите участников',
    createGroupButton: 'Создать группу',
    cancelButton: 'Отмена',
    profileTitle: 'Профиль',
    editProfile: 'Редактировать профиль',
    saveChanges: 'Сохранить изменения',
    profileSaved: 'Профиль обновлён',
    changePhoto: 'Изменить фото',
    languageLabel: 'Язык интерфейса',
    russianName: 'Русский',
    tajikName: 'Тоҷикӣ',
    englishName: 'English',
    chineseName: '中文（简体）',
    logoutButton: 'Выйти из аккаунта',
    accountInfo: 'Данные аккаунта',
    allowFindByPhoneLabel: 'Разрешить находить меня по номеру',
    allowFindByPhoneHint: 'Другие смогут найти ваш профиль, зная ваш точный номер. Сам номер остаётся скрытым.',
    bindPhoneButton: 'Подтвердить номер по SMS',
    phoneVerifiedBadge: 'Подтверждён',
    phoneBindSuccess: 'Номер телефона подтверждён и привязан',
    missingPhoneBanner: 'Добавьте и подтвердите номер телефона в профиле для восстановления доступа.',
    addPhoneAction: 'Добавить',
    dbReadyNote: 'Подключён сервер реального времени (WebSocket + REST API) со слоем адаптера БД, готовым к переходу на PostgreSQL или Firebase.',
    micPermissionError: 'Нет доступа к микрофону. Разрешите доступ в настройках браузера.',
    uploadError: 'Не удалось загрузить файл. Проверьте формат и размер (до 10 МБ).',
    photoCaptionPlaceholder: 'Добавьте подпись (необязательно)...',
    sendAsFileAction: 'Отправить как файл',
    originalQualityBadge: 'Исходное качество',
    openOriginalAction: 'Открыть оригинал',
    downloadOriginalAction: 'Скачать оригинал',
    fileTooLargeError: 'Файл слишком большой. Максимальный размер — 50 МБ.',
    unsupportedFileTypeError: 'Этот тип файла не поддерживается. Выберите фото, видео или документ (PDF, DOCX, XLSX, TXT, ZIP).',
    fileEmptyError: 'Выбранный файл пустой.',
    fileMessageLabel: 'Файл',
    fileCaptionPlaceholder: 'Подпись к файлу (необязательно)...',
    attachMenuLabel: 'Прикрепить',
    geolocationAction: 'Геолокация',
    geolocationModalTitle: 'Отправить геолокацию?',
    geolocationLoading: 'Определение местоположения…',
    geolocationAddressLoading: 'Определение названия места…',
    geolocationAddressUnknown: 'Название места не определено — будут отправлены координаты',
    geolocationCoordinatesLabel: 'Координаты',
    geolocationAccuracyLabel: 'Точность',
    geolocationConfirmSend: 'Отправить точку',
    geolocationPermissionDenied: 'Доступ к геолокации запрещён. Разрешите доступ к местоположению в настройках браузера и попробуйте снова.',
    geolocationUnavailable: 'Геолокация недоступна на этом устройстве или в текущем браузере.',
    geolocationTimeout: 'Время ожидания определения местоположения истекло. Попробуйте ещё раз.',
    locationMessageLabel: 'Геолокация',
    openOnMapAction: 'Открыть на карте',
    geolocationCaptionPlaceholder: 'Комментарий к точке (необязательно)...',
    sendButton: 'Отправить',
    closeButton: 'Закрыть',
    backButton: 'Назад',
    today: 'Сегодня',
    yesterday: 'Вчера',
    startChatAction: 'Написать',
    addToContactsAction: 'Добавить в контакты',
    inContactsBadge: 'В контактах',
    savedContactsSectionTitle: 'Мои контакты',
    otherUsersSectionTitle: 'Все пользователи',
    addContactButton: 'Добавить контакт',
    addContactModalSubtitle: 'Найдите человека по имени, @username или номеру телефона и нажмите «Добавить в контакты».',
    refreshContactsAction: 'Обновить',
    noSavedContactsHint: 'Добавьте друзей кнопкой «Добавить контакт» или из списка ниже — они всегда будут закреплены здесь.',
    showAllContactsAction: 'Показать всех',
    phoneNotFoundTitle: 'Пользователь с таким номером не найден. Возможно, он ещё не зарегистрирован.',
    phoneSearchSectionTitle: 'Проверка номера в Taj Chat',
    phoneSearchRegistered: 'Зарегистрирован в Taj Chat',
    phoneSearchYourNumber: 'Это ваш номер — зарегистрирован в Taj Chat',
    phoneSearchNotRegistered: 'Не зарегистрирован в Taj Chat',
    phoneSearchEnterMore: 'Введите полный номер (минимум 9 цифр)',
    phoneSearchOpenChat: 'Написать',
    inviteToTajChatButton: 'Пригласить в Taj Chat',
    inviteShareText: 'Привет! Присоединяйся ко мне в Taj Chat — быстром мессенджере для общения и звонков:',
    inviteCopiedNotice: 'Приглашение и ссылка скопированы',
    shareInviteTitle: 'Поделиться приглашением',
    copyInviteButton: 'Скопировать приглашение',
    chatSettingsTitle: 'Настройки чата',
    hideChatAction: 'Скрыть чат',
    hideChatConfirmMessage: 'Скрыть этот чат? Его можно будет вернуть в настройках',
    hiddenChatsTitle: 'Скрытые чаты',
    hiddenChatsSubtitle: 'Скрытые переписки не показываются в основном списке, но сообщения и звонки сохраняются.',
    noHiddenChats: 'Нет скрытых чатов',
    unhideChatAction: 'Показать снова',
    translateBarTitle: 'Перевод сообщений',
    autoTranslateToggle: 'Автоперевод сообщений',
    translationTargetLabel: 'Переводить на',
    translationPrefix: 'Перевод:',
    translatingStatus: 'Перевод…',
    translationFailed: 'Не удалось перевести',
    translationNotConfigured: 'Для перевода запустите сервер и укажите API‑ключ.',
    translationTemporarilyUnavailable: 'Перевод временно недоступен',
    translateAction: 'Перевести',
    speakTranslationAction: 'Озвучить',
    stopSpeakingAction: 'Остановить',
    speakingLoadingStatus: 'Озвучивание…',
    ttsUnavailableNotice: 'Озвучка временно недоступна',
    blockedContactStatus: 'Контакт заблокирован',
    blockContactAction: 'Заблокировать контакт',
    unblockContactAction: 'Разблокировать',
    blockConfirmMessage: 'Заблокировать этот контакт? Вы не сможете отправлять ему сообщения, а его новые сообщения и уведомления будут скрыты.',
    unblockConfirmMessage: 'Разблокировать этот контакт? Вы снова сможете отправлять ему сообщения и получать уведомления.',
    blockedComposerNotice: 'Контакт заблокирован. Разблокируйте его, чтобы отправлять сообщения.',
    directoryContactLabel: 'Сообщество',
    callVoiceButton: 'Позвонить',
    callVideoButton: 'Видеозвонок',
    callingStatus: 'Вызов...',
    incomingVoiceCall: 'Входящий голосовой звонок',
    incomingVideoCall: 'Входящий видеозвонок',
    acceptCall: 'Принять',
    declineCall: 'Отклонить',
    cancelCall: 'Отменить',
    endCall: 'Завершить',
    muteMic: 'Выключить микрофон',
    unmuteMic: 'Включить микрофон',
    disableCamera: 'Выключить камеру',
    enableCamera: 'Включить камеру',
    switchCamera: 'Переключить камеру',
    speakerphone: 'Громкая связь',
    videoEffectsButton: 'Эффекты',
    videoEffectsTitle: 'Видеоэффекты',
    effectNone: 'Без эффекта',
    effectBlur: 'Размытие фона',
    effectGrayscale: 'Чёрно-белый',
    effectSepia: 'Сепия',
    effectMirror: 'Зеркально',
    disableEffectButton: 'Выкл. эффект',
    callNoAnswer: 'Нет ответа',
    callUserOffline: 'Пользователь не в сети',
    callUserBusy: 'Занято',
    callRejected: 'Звонок отклонён',
    callEnded: 'Звонок завершён',
    callConnecting: 'Соединение...',
    callPermissionTitle: 'Нужен доступ к микрофону и камере',
    callPermissionBodyMic: 'Чтобы совершать голосовые звонки, разрешите доступ к микрофону.',
    callPermissionBodyCamMic: 'Чтобы совершать видеозвонки, разрешите доступ к камере и микрофону.',
    callPermissionHttpsHint: 'В браузере звонки работают только по защищённому соединению HTTPS.',
    callPermissionSteps:
      'Как включить: нажмите на значок замка (или настроек) в адресной строке браузера → «Разрешения» → включите «Микрофон» и «Камера», затем обновите страницу. На телефоне также проверьте Настройки → Приложения → Браузер → Разрешения.',
    tryAgainButton: 'Повторить попытку',
    callHistoryVoice: 'Голосовой звонок',
    callHistoryVideo: 'Видеозвонок',
    callHistoryMissed: 'Пропущенный звонок',
    minShort: 'мин',
    secShort: 'с',
    emojiButtonLabel: 'Эмодзи',
    emojiSearchPlaceholder: 'Поиск эмодзи...',
    emojiNoResults: 'Эмодзи не найдены',
    emojiRecentEmpty: 'Здесь появятся недавние эмодзи',
    addReactionLabel: 'Добавить реакцию',
    moreReactionsLabel: 'Другие эмодзи',
    callsTab: 'Звонки',
    noCallsTitle: 'Пока нет звонков',
    noCallsSubtitle: 'История голосовых и видеозвонков появится здесь.',
    callOutgoing: 'Исходящий',
    callIncoming: 'Входящий',
    themeLabel: 'Тема оформления',
    themeDark: 'Тёмная',
    themeLight: 'Светлая',
    msgStatusSent: 'Отправлено',
    msgStatusDelivered: 'Доставлено',
    msgStatusRead: 'Прочитано',
    notifPromptTitle: 'Уведомления Taj Chat',
    notifPromptBody: 'Включить уведомления, чтобы не пропускать сообщения и звонки',
    notifEnableButton: 'Включить',
    notifLaterButton: 'Позже',
    notificationsTitle: 'Уведомления',
    notifMessagesLabel: 'Сообщения',
    notifCallsLabel: 'Звонки',
    notifSoundLabel: 'Звук',
    notifShowTextLabel: 'Показывать текст сообщения',
    notifShowTextHint: 'Если выключено, в уведомлении показывается только «Новое сообщение».',
    notifActiveBadge: 'Push включены',
    notifEnableNow: 'Включить push-уведомления',
    notifDeniedHint:
      'Уведомления отключены в настройках браузера. Чтобы включить: нажмите на значок замка (или настроек) рядом с адресом сайта → «Разрешения» → «Уведомления» → «Разрешить», затем обновите страницу.',
    notifUnsupportedNote:
      'Push-уведомления недоступны в этом окружении (нужен защищённый адрес HTTPS и поддержка Service Worker).',
    installSectionTitle: 'Скачать приложение',
    installSectionHint: 'Установите Taj Chat на телефон или компьютер для быстрого запуска и push-уведомлений.',
    installAppButton: 'Скачать приложение',
    installInstalledBadge: 'Установлено',
    installIosHint: 'Нажмите «Поделиться», затем «На экран Домой»',
    installIosSteps:
      'На iPhone и iPad push-уведомления работают после добавления на экран Домой: откройте меню Safari («Поделиться» внизу экрана) и выберите «На экран «Домой»».',
    installModalTitle: 'Скачать Taj Chat',
    installModalAndroidSteps:
      'Откройте меню браузера (⋮ в правом верхнем углу) и выберите «Установить приложение» или «Добавить на главный экран».',
    installModalDesktopSteps:
      'Нажмите значок установки в правой части адресной строки браузера или откройте меню (⋮) → «Установить Taj Chat».',
    installModalOpenInBrowserNote:
      'Если вы открыли сайт внутри Telegram или другого приложения, сначала откройте ссылку в Safari или Chrome.',
    replyAction: 'Ответить',
    replyingToLabel: 'Ответ на',
    replyPhotoLabel: 'Фотография',
    replyVoiceLabel: 'Голосовое сообщение',
    replyFileLabel: 'Файл',
    replyLocationLabel: 'Геолокация',
    editMessageAction: 'Редактировать',
    editingMessageLabel: 'Редактирование сообщения',
    editedBadge: 'изменено',
    saveEditButton: 'Сохранить',
    forwardAction: 'Переслать',
    forwardModalTitle: 'Переслать сообщение',
    forwardSelectChatsHint: 'Выберите чаты для пересылки',
    forwardedFromLabel: 'Переслано от',
    forwardConfirmButton: 'Переслать',
    forwardedNotice: 'Сообщение переслано',
    searchInChatPlaceholder: 'Поиск в чате...',
    searchInChatLabel: 'Поиск по сообщениям',
    searchNoMatches: 'Совпадений нет',
    pinMessageAction: 'Закрепить в чате',
    unpinMessageAction: 'Открепить',
    pinnedMessageLabel: 'Закреплённое сообщение',
    pinChatAction: 'Закрепить чат',
    unpinChatAction: 'Открепить чат',
    chatActionPinContact: 'Закрепить контакт',
    chatActionUnpinContact: 'Открепить контакт',
    chatActionHide: 'Скрыть контакт',
    chatActionForward: 'Переслать',
    chatActionReply: 'Ответить',
    chatActionDelete: 'Удалить',
    chatActionCopied: 'Скопировано для пересылки',
    documentMessageLabel: 'Документ',
    transcribeVoiceAction: 'Расшифровать',
    transcribingVoiceStatus: 'Расшифровка…',
    voiceTranscriptLabel: 'Текст:',
    voiceTranscriptEmpty: 'Речь не распознана',
    transcribeUnavailableNotice: 'Расшифровка временно недоступна',
    groupManageTitle: 'Управление группой',
    groupTitleLabel: 'Название группы',
    saveGroupTitleButton: 'Сохранить название',
    addMembersAction: 'Добавить участников',
    addMembersModalTitle: 'Добавить в группу',
    removeMemberAction: 'Удалить',
    leaveGroupAction: 'Выйти из группы',
    leaveGroupConfirm: 'Вы уверены, что хотите покинуть эту группу?',
    groupCreatorBadge: 'Создатель',
    groupInvitePrivacyError: 'Пользователь запретил приглашать себя в группы в настройках приватности.',
    noAvailableMembers: 'Нет доступных контактов для добавления',
    privacySettingsTitle: 'Приватность',
    privacyShowLastSeenLabel: 'Кто видит статус и время визита',
    privacyAllowCallsLabel: 'Кто может мне звонить',
    privacyAllowGroupInvitesLabel: 'Кто может добавлять меня в группы',
    privacyEveryone: 'Все',
    privacyContacts: 'Мои контакты',
    privacyNobody: 'Никто',
    appearanceSettingsTitle: 'Персонализация чатов',
    wallpaperLabel: 'Фон переписки',
    wallpaperDefault: 'Классика',
    wallpaperAurora: 'Северное сияние',
    wallpaperMidnight: 'Полночь',
    wallpaperEmerald: 'Изумруд',
    wallpaperWarm: 'Тёплый закат',
    fontSizeLabel: 'Размер текста сообщений',
    fontSizeSmall: 'Мелкий',
    fontSizeMedium: 'Обычный',
    fontSizeLarge: 'Крупный',
    showWatermarkLabel: 'Аватар собеседника на фоне чата',
    showWatermarkHint: 'Показывать полупрозрачное фото контакта в центре окна переписки.',
    folderAll: 'Все',
    folderDirect: 'Личные',
    folderGroups: 'Группы',
    folderUnread: 'Непрочитанные',
    muteChatAction: 'Выключить звук',
    unmuteChatAction: 'Включить звук',
    chatMutedBadge: 'Без звука',
    pollAction: 'Опрос',
    createPollTitle: 'Создать опрос',
    pollQuestionLabel: 'Вопрос',
    pollQuestionPlaceholder: 'Например: Во сколько встречаемся?',
    pollOptionsLabel: 'Варианты ответа',
    pollOptionPlaceholder: 'Вариант',
    pollAddOption: 'Добавить вариант',
    pollMultiChoiceLabel: 'Можно выбрать несколько вариантов',
    pollCreateButton: 'Опубликовать опрос',
    pollVotesCount: 'голосов',
    pollMessageLabel: 'Опрос',
    disappearingTitle: 'Исчезающие сообщения',
    disappearingOff: 'Выкл.',
    disappearing24h: '24 часа',
    disappearing7d: '7 дней',
    disappearingNotice: 'Автоудаление сообщений:',
    shareScreenAction: 'Экран',
    stopScreenShareAction: 'Остановить экран',
    screenSharingBadge: 'Демонстрация экрана',
    groupCallVoiceButton: 'Групповой звонок',
    groupCallVideoButton: 'Групповое видео',
    groupCallTitle: 'Групповой звонок',
    groupCallJoinButton: 'Присоединиться',
    groupCallLeaveButton: 'Выйти',
    groupCallActiveBanner: 'Идёт групповой звонок',
    groupCallParticipantsCount: 'участн.',
    incomingGroupCall: 'Приглашение в групповой звонок',
    storiesTitle: 'Истории',
    myStoryLabel: 'Моя история',
    addStoryButton: 'Добавить',
    storyTextTab: 'Текст',
    storyPhotoTab: 'Фото',
    storyTextPlaceholder: 'Поделитесь новостью или статусом на 24 часа...',
    storyPublishButton: 'Опубликовать на 24 ч',
    storyEmptyHint: 'Расскажите друзьям, как проходит ваш день',
    storyViewedBy: 'Просмотры:',
    deleteStoryAction: 'Удалить историю',
    storyJustNow: 'только что',
    pinLockTitle: 'Блокировка по PIN-коду',
    pinLockHint: 'Защитите доступ к переписке 4-значным кодом на этом устройстве.',
    pinEnableButton: 'Установить PIN',
    pinChangeButton: 'Изменить PIN',
    pinDisableButton: 'Отключить PIN',
    pinEnterTitle: 'Введите PIN-код',
    pinSetNewTitle: 'Придумайте 4-значный PIN',
    pinConfirmTitle: 'Повторите PIN-код',
    pinWrongCode: 'Неверный PIN-код',
    pinMismatch: 'Коды не совпадают, попробуйте снова',
    pinEnabledBadge: 'Защита включена',
    lockAppNowButton: 'Заблокировать сейчас',
    pinDisabledNotice: 'PIN-код отключён',
    appIconTitle: 'Цвет иконки Taj Chat',
    appIconSubtitle: 'Выберите стиль значка приложения (#1–#7 или классический).',
    appIconDefault: 'Классика',
    appIconVariant1: '#1 Индиго и мята',
    appIconVariant2: '#2 Бирюза и синий',
    appIconVariant3: '#3 Изумруд и лайм',
    appIconVariant4: '#4 Коралл и синий',
    appIconVariant5: '#5 Мандарин и фиолет',
    appIconVariant6: '#6 Графит и изумруд',
    appIconVariant7: '#7 Янтарь и фуксия',
    cloudSyncTitle: 'Облачная синхронизация (Google)',
    cloudSyncHint: 'Сохраняйте язык, оформление, тему иконки и настройки в облаке для входа с других устройств.',
    cloudSyncConnectButton: 'Войти через Google',
    cloudSyncNowButton: 'Сохранить в облако',
    cloudSyncRestoreButton: 'Загрузить из облака',
    cloudSyncDisconnectButton: 'Отключить',
    cloudSyncSavedNotice: 'Настройки сохранены в облаке',
    cloudSyncRestoredNotice: 'Настройки восстановлены из облака',
    cloudSyncEmptyNotice: 'В облаке пока нет сохранённых настроек',
    cloudSyncErrorNotice: 'Не удалось выполнить синхронизацию',
    accountSecurityTitle: 'Защита аккаунта и сеансов',
    accountSecurityHint: 'Меняйте пароль и мгновенно отключайте все остальные устройства с активными сеансами.',
    changePasswordButton: 'Сменить пароль',
    currentPasswordLabel: 'Текущий пароль',
    accountNewPasswordLabel: 'Новый пароль',
    confirmNewPasswordLabel: 'Повторите новый пароль',
    accountSavePasswordButton: 'Обновить пароль',
    passwordUpdatedNotice: 'Пароль обновлён, старые сеансы завершены',
    logoutOtherSessionsButton: 'Завершить все другие сеансы',
    logoutOtherSessionsNotice: 'Все остальные сеансы и устройства отключены',
    channelChatMode: 'Канал',
    createChannelButton: 'Создать канал',
    channelNamePlaceholder: 'Название канала',
    channelBadge: 'Канал',
    channelReadOnlyNotice: 'Публиковать в этот канал могут только администраторы',
    channelSubscribersCount: 'подписч.',
    channelPostForbiddenError: 'Публиковать сообщения могут только администраторы канала.',
    adminBadge: 'Админ',
    promoteAdminAction: 'Сделать админом',
    demoteAdminAction: 'Снять права админа',
    onlyAdminsEditToggle: 'Только админы меняют название',
    onlyAdminsInviteToggle: 'Только админы добавляют участников',
    sharedMediaButton: 'Медиа и ссылки чата',
    sharedMediaTitle: 'Общие медиа и ссылки',
    mediaTabVisual: 'Фото',
    mediaTabVoice: 'Голосовые',
    mediaTabFiles: 'Файлы',
    mediaTabLinks: 'Ссылки',
    mediaTabEmpty: 'В этом разделе пока ничего нет',
    scheduleSendButton: 'Запланировать отправку',
    scheduledModalTitle: 'Отложенные сообщения',
    scheduleDateTimeLabel: 'Дата и время отправки',
    scheduleConfirmButton: 'Запланировать',
    scheduledEmpty: 'Нет запланированных сообщений',
    schedulePreset15m: 'Через 15 мин',
    schedulePreset1h: 'Через 1 час',
    schedulePresetTomorrow: 'Завтра 09:00',
    scheduledAddedNotice: 'Сообщение запланировано',
    scheduledInvalidTimeNotice: 'Выберите время минимум на 1 минуту позже текущего',
    emojiTabLabel: 'Эмодзи',
    stickerTabLabel: 'Стикеры',
    gifTabLabel: 'GIF',
    stickerMessageLabel: 'Стикер',
    createStickerButton: 'Создать стикер',
    createStickerTitle: 'Конструктор стикеров',
    myStickersSection: 'Мои стикеры',
    stickerChoosePhoto: 'Выбрать фото',
    stickerChangePhoto: 'Другое фото',
    stickerRemovePhoto: 'Без фото',
    stickerShapeLabel: 'Форма',
    stickerShapeSquare: 'Квадрат',
    stickerShapeCircle: 'Круг',
    stickerShapeHeart: 'Сердце',
    stickerShapeStar: 'Звезда',
    stickerRemoveBgLabel: 'Убрать фон',
    stickerBgToleranceLabel: 'Чувствительность',
    stickerOutlineLabel: 'Обводка',
    stickerOutlineWhite: 'Белая',
    stickerOutlinePurple: 'Фиолетовая',
    stickerOutlineNone: 'Нет',
    stickerTextPlaceholder: 'Текст на стикере (необязательно)...',
    stickerLabelPlaceholder: 'Название для поиска (например: Привет)',
    stickerZoomLabel: 'Масштаб',
    stickerDragHint: 'Перетащите фото пальцем или мышью',
    stickerSaveAction: 'Сохранить',
    stickerSaveAndSendAction: 'Отправить стикер',
    stickerLimitError: 'Достигнут лимит (50 стикеров). Удалите лишние.',
    deleteCustomStickerLabel: 'Удалить стикер',
    stickerChooseVideo: 'Выбрать видео',
    stickerRemoveVideo: 'Убрать видео',
    stickerVideoTrimLabel: 'Вырезать фрагмент',
    stickerVideoStartLabel: 'Начало',
    stickerVideoDurationLabel: 'Длительность',
    stickerVideoRendering: 'Вырезаем стикер...',
    stickerVideoUnsupportedError: 'Не удалось обработать видео в этом браузере. Попробуйте другой ролик (MP4/WebM).',
    stickerVideoTooShortHint: 'Отрезок от 0.6 до 3.5 сек · видеостикер зациклится',
    aiSummaryButton: 'Краткий пересказ (ИИ)',
    aiSummaryTitle: 'Краткая выжимка переписки',
    aiSummaryRecentTab: 'Последние сообщения',
    aiSummaryUnreadTab: 'Непрочитанные',
    aiSummaryLoading: 'Анализируем сообщения…',
    aiSummaryUnavailable: 'Сервис ИИ-пересказа временно недоступен или не настроен ключ API.',
    aiSummaryEmpty: 'Нет текстовых сообщений для анализа.',
    aiSummaryMessagesCount: 'Проанализировано сообщений:',
    exportChatTitle: 'Экспорт истории переписки',
    exportChatTxtButton: 'Скачать .TXT',
    exportChatJsonButton: 'Скачать .JSON',
    biometricTitle: 'Биометрия / Passkey',
    biometricHint: 'Разблокируйте приложение через Face ID, Touch ID или сканер отпечатка.',
    biometricEnableButton: 'Подключить биометрию',
    biometricDisableButton: 'Отключить биометрию',
    biometricUnlockButton: 'Войти по биометрии',
    biometricEnabledBadge: 'Биометрия активна',
    biometricUnavailableNotice: 'Биометрия недоступна в этом браузере или окне.',
    biometricFailedNotice: 'Не удалось подтвердить биометрию. Введите PIN-код.',
    legalSectionTitle: 'Правила и удаление аккаунта',
    privacyPolicyLink: 'Политика конфиденциальности',
    termsOfServiceLink: 'Условия использования',
    offerLink: 'Публичная оферта',
    deleteAccountLink: 'Удаление аккаунта и данных',
    deleteAccountTitle: 'Удалить аккаунт навсегда',
    deleteAccountHint: 'Профиль, контакты, личные чаты, настройки уведомлений и сохранённые сессии будут удалены без возможности восстановления.',
    deleteAccountButton: 'Удалить аккаунт',
    deleteAccountConfirmHint: 'Для подтверждения введите ваш текущий пароль. Это действие необратимо.',
    deleteAccountPasswordPlaceholder: 'Текущий пароль',
    deleteAccountSuccess: 'Ваш аккаунт и связанные данные безвозвратно удалены.',
    backToAppButton: 'Вернуться в Taj Chat',
    copyPublicUrlButton: 'Копировать ссылку',
    releaseUrlsLabel: 'Публичные ссылки для Google Play Console',
    recordVideoNote: 'Записать видеокружочек',
    videoNoteMessage: 'Видеокружочек',
    replyVideoNoteLabel: 'Видеосообщение',
    videoNoteRecordingHint: 'Запись кружочка · до 60 сек',
    videoNoteFlipCamera: 'Сменить камеру',
    videoNoteCamPermissionError: 'Нет доступа к камере или микрофону. Разрешите доступ в настройках браузера.',
    videoNoteUnsupportedError: 'Запись видеосообщений не поддерживается в этом браузере.',
    folderArchive: 'Архив',
    archiveChatAction: 'В архив',
    unarchiveChatAction: 'Из архива',
    archiveChatConfirmMessage: 'Переместить этот чат в архив? Переписка, контакты и звонки сохранятся.',
    archivedChatsEmpty: 'В архиве пока пусто. Нажмите значок архива на любом чате, чтобы убрать его с главного экрана.',
    blockedListTitle: 'Чёрный список',
    blockedListHint: 'Заблокированные контакты не могут звонить вам и писать сообщения.',
    blockedListEmpty: 'В чёрном списке пока никого нет.',
    activeSessionsTitle: 'Активные сессии и устройства',
    activeSessionsHint: 'Управляйте входами в ваш аккаунт и завершайте незнакомые сеансы.',
    sessionCurrentBadge: 'Это устройство',
    terminateSessionAction: 'Завершить',
    sessionTerminatedNotice: 'Сессия завершена',
    sessionLastActiveLabel: 'Активность:',
    helpFeedbackTitle: 'Помощь и отзывы',
    helpFeedbackHint: 'Ответы на частые вопросы, отправка отзыва и связь с поддержкой.',
    helpFeedbackOpenButton: 'Открыть помощь и отзывы',
    helpFaqTab: 'Вопросы (FAQ)',
    helpFeedbackTab: 'Оставить отзыв',
    faq1Q: 'Как работают голосовые и видеокружочки?',
    faq1A: 'Нажмите на иконку микрофона или камеры справа в строке ввода. Видеокружочки записываются до 60 секунд и проигрываются прямо в чате по нажатию.',
    faq2Q: 'Как сделать свой стикер из фото или видео?',
    faq2A: 'Откройте панель эмодзи → «Стикеры» → «Создать стикер». Вы можете вырезать объект из фото, задать форму (круг, сердце, звезда) или вырезать короткий фрагмент из видео.',
    faq3Q: 'Как включить перевод сообщений?',
    faq3A: 'Откройте чат и нажмите на панель перевода сверху или на кнопку «Перевести» в меню любого сообщения. Поддерживаются русский, таджикский, английский и китайский языки.',
    faq4Q: 'Как защитить вход на телефоне?',
    faq4A: 'В разделе Профиль включите «PIN-код на вход» и при необходимости подключите биометрию (Face ID / отпечаток пальца).',
    faq5Q: 'Что делает архив и чёрный список?',
    faq5A: 'Архив скрывает чат с основного списка без удаления истории. Чёрный список блокирует входящие сообщения и звонки от выбранного контакта.',
    feedbackCategoryLabel: 'Тема обращения',
    feedbackCatBug: 'Ошибка',
    feedbackCatIdea: 'Идея',
    feedbackCatQuestion: 'Вопрос',
    feedbackCatOther: 'Другое',
    feedbackSubjectLabel: 'Заголовок',
    feedbackSubjectPlaceholder: 'Коротко опишите суть...',
    feedbackMessageLabel: 'Подробное сообщение',
    feedbackMessagePlaceholder: 'Расскажите, что понравилось или какую проблему нужно исправить...',
    feedbackRatingLabel: 'Оценка приложения',
    feedbackSubmitButton: 'Отправить отзыв',
    feedbackSubmittedNotice: 'Спасибо! Ваш отзыв сохранён и передан команде Taj Chat.',
    feedbackHistoryTitle: 'Мои обращения',
    feedbackSupportEmailLabel: 'Почта поддержки:',
    offlineBannerTitle: 'Нет подключения к интернету',
    offlineBannerHint: 'Доступен просмотр загруженных чатов. Отправка возобновится в сети.',
    onlineRestoredNotice: 'Соединение с интернетом восстановлено',
    pwaUpdateTitle: 'Доступна новая версия Taj Chat',
    pwaUpdateHint: 'Обновите приложение, чтобы получить новые функции и исправления.',
    pwaUpdateButton: 'Обновить',
    pwaUpdateAppAction: 'Обновить приложение',
    pwaCheckUpdateButton: 'Проверить обновления',
    pwaCheckingUpdateNotice: 'Проверка обновлений...',
    pwaUpToDateNotice: 'У вас установлена последняя версия приложения',
    pwaOfflineSendError: 'Нет сети. Подключитесь к интернету для отправки.',
    qrInviteTitle: 'QR-код и ссылка',
    myQrCodeTitle: 'Мой QR-код и ссылка',
    myQrCodeHint: 'Покажите QR-код или отправьте ссылку, чтобы вас быстро нашли в Taj Chat.',
    myQrOpenButton: 'Мой QR-код',
    groupInviteTitle: 'Приглашение по ссылке и QR',
    groupInviteHint: 'Поделитесь ссылкой или QR-кодом для быстрого входа в чат.',
    qrOpenButton: 'QR и ссылка',
    generateInviteButton: 'Создать ссылку',
    resetInviteButton: 'Сбросить ссылку',
    revokeInviteButton: 'Отозвать',
    copyLinkButton: 'Копировать ссылку',
    linkCopiedNotice: 'Ссылка скопирована',
    joinGroupTitle: 'Приглашение в чат',
    joinGroupAction: 'Присоединиться',
    joinMembersCount: 'участников',
    inviteInvalidNotice: 'Ссылка-приглашение недействительна или отозвана.',
    openProfileAction: 'Написать',
    globalSearchMessagesTitle: 'Найденные сообщения',
    globalSearchNoMessages: 'В сообщениях ничего не найдено',
    globalSearchMinChars: 'Введите от 2 символов для поиска по всем чатам',
    mentionTitle: 'Упомянуть участника',
    mentionAllEmpty: 'Нет подходящих участников',
    photoEditorTitle: 'Редактор фото',
    photoRotateAction: 'Повернуть',
    photoCropOriginal: 'Оригинал',
    photoCropSquare: '1:1',
    photoCrop43: '4:3',
    photoCrop169: '16:9',
    photoDrawMode: 'Кисть',
    photoTextMode: 'Текст',
    photoTextPlaceholder: 'Подпись на фото...',
    photoUndoAction: 'Отменить',
    photoQualityStandard: 'Стандарт',
    photoQualityCompact: 'Эконом (сжатие)',
    photoEstimatedSize: 'Размер:',
    photoSendAction: 'Отправить фото',
    offlineQueuedBadge: 'Ожидание сети',
    offlineQueueSending: 'Отправка...',
    offlineQueueFailed: 'Не доставлено',
    retrySendAction: 'Повторить',
    viewOnceToggle: '1× Однократно',
    viewOncePhotoLabel: 'Фото (1×)',
    viewOnceVideoLabel: 'Видео (1×)',
    viewOnceTapToOpen: 'Нажмите для просмотра',
    viewOnceOpenedLabel: 'Просмотрено',
    viewOnceModalHint: 'Однократный просмотр — медиа удалится после закрытия.',
    folderLocked: 'Закрытые',
    lockChatAction: 'Закрыть чат',
    unlockChatAction: 'Открыть чат',
    lockedChatsHint: 'Закрытые чаты скрыты из общего списка и защищены PIN-кодом.',
    lockedChatsEmpty: 'Нет закрытых чатов.',
    lockedSetupPinHint: 'Сначала задайте 4-значный PIN-код в Профиле, чтобы защитить закрытые чаты.',
    starredMessagesTitle: 'Избранные сообщения',
    starMessageAction: 'В избранное',
    unstarMessageAction: 'Убрать звезду',
    starredEmpty: 'Вы ещё не добавили сообщения в избранное.',
    jumpToMessageAction: 'Перейти',
    privacyReadReceiptsLabel: 'Отчёты о прочтении (синие галочки)',
    privacyReadReceiptsHint: 'Если выключить, вы также не будете видеть отчёты о прочтении в личных чатах.',
    privacyShowAvatarLabel: 'Кто видит моё фото профиля',
    privacyShowBioLabel: 'Кто видит раздел «О себе»',
    broadcastsTitle: 'Списки рассылки',
    broadcastNewButton: 'Новый список',
    broadcastListNamePlaceholder: 'Название списка (например: Клиенты)',
    broadcastRecipientsLabel: 'Получатели',
    broadcastSendPlaceholder: 'Текст рассылки всем получателям...',
    broadcastSendButton: 'Разослать',
    broadcastSentNotice: 'Рассылка отправлена',
    broadcastEmpty: 'Создайте список рассылки для отправки сообщений нескольким контактам лично.',
    contactCardAction: 'Контакт',
    contactCardMessageLabel: 'Контакт',
    selectContactTitle: 'Отправить контакт',
    writeMessageAction: 'Написать',
    liveLocationModeNow: 'Только сейчас',
    liveLocationMode15m: 'Живая 15 мин',
    liveLocationMode1h: 'Живая 1 час',
    liveLocationBadge: 'LIVE',
    liveLocationStopAction: 'Остановить',
    liveLocationStoppedBadge: 'Завершено',
    liveLocationSharingBanner: 'Трансляция вашей геопозиции активна',
    storyVideoTab: 'Видео',
    storyVideoHint: 'Выберите короткий видеоролик (до 50 МБ)',
    discoverTitle: 'Сообщества и каналы',
    channelsCatalogTab: 'Каталог каналов',
    communitiesTab: 'Сообщества',
    publicChannelToggle: 'Публичный канал (виден в каталоге)',
    channelDescriptionLabel: 'Описание канала',
    channelDescriptionPlaceholder: 'О чём этот канал...',
    subscribeChannelAction: 'Подписаться',
    subscribedBadge: 'Подписка',
    communityCreateButton: 'Создать сообщество',
    communityNamePlaceholder: 'Название сообщества',
    communityJoinAction: 'Вступить',
    communityAddGroupAction: 'Добавить группу',
    communityMembersCount: 'участников',
    communityGroupsCount: 'групп',
    discoverEmpty: 'Пока ничего не найдено.',
    qrLoginTab: 'По QR-коду',
    qrLoginTitle: 'Вход по QR-коду',
    qrLoginHint: 'Откройте Taj Chat на телефоне → Профиль → Привязать устройство и отсканируйте или вставьте код.',
    qrLoginRefreshing: 'Обновляем QR...',
    qrFindTab: 'Контакт по QR',
    qrFindTitle: 'Найти контакт по QR-коду',
    qrFindHint: 'Отсканируйте QR-код друга камерой, выберите фото QR из галереи или вставьте ссылку из профиля.',
    qrStartCameraButton: 'Сканировать камерой',
    qrStopCameraButton: 'Остановить камеру',
    qrUploadPhotoButton: 'Загрузить фото QR',
    qrPastePlaceholder: 'Вставьте ссылку или @username из QR...',
    qrFindButton: 'Найти',
    qrNotRecognizedError: 'Не удалось распознать QR-код на изображении. Попробуйте более чёткое фото.',
    qrCameraDeniedError: 'Нет доступа к камере. Разрешите камеру или загрузите фото QR-кода.',
    qrWrongDeviceLinkHint: 'Это QR-код привязки устройства. Чтобы войти по нему, откройте вкладку «По QR-коду».',
    qrContactNotFoundError: 'Контакт по этому QR-коду не найден.',
    qrLoginToChatHint: 'Войдите или зарегистрируйтесь, чтобы добавить контакт и начать переписку.',
    qrLoginAndOpenButton: 'Войти и открыть',
    qrRegisterAndOpenButton: 'Регистрация и чат',
    qrPendingBanner: 'После входа откроется контакт:',
    linkDeviceButton: 'Привязать устройство по QR',
    linkDeviceHint: 'Отсканируйте QR-код на экране входа нового устройства или вставьте строку.',
    linkDeviceInputPlaceholder: 'tajchat-link:...',
    linkDeviceConfirmButton: 'Подтвердить вход',
    linkDeviceSuccessNotice: 'Устройство успешно привязано!',
    linkDeviceScanCamera: 'Сканировать камерой',
    linkDeviceErrorNotice: 'Не удалось привязать устройство. Проверьте код.',
    businessTitle: 'Бизнес-инструменты',
    businessHint: 'Бизнес-профиль, каталог товаров, быстрые ответы / и автоответчик.',
    businessEnableToggle: 'Включить Бизнес-аккаунт',
    businessCategoryLabel: 'Категория бизнеса',
    businessAddressLabel: 'Адрес',
    businessHoursLabel: 'Часы работы',
    businessGreetingLabel: 'Приветственное сообщение',
    businessAwayToggle: 'Автоответ «Нет на месте»',
    businessAwayLabel: 'Текст автоответа (раз в 30 мин)',
    businessQuickRepliesTitle: 'Быстрые ответы (через /)',
    businessShortcutPlaceholder: 'Команда (напр. price)',
    businessReplyTextPlaceholder: 'Текст быстрого ответа...',
    businessAddQuickReply: 'Добавить шаблон',
    businessCatalogTitle: 'Каталог товаров и услуг',
    businessItemTitlePlaceholder: 'Название товара/услуги',
    businessItemPricePlaceholder: 'Цена (напр. 150 сомони)',
    businessItemDescPlaceholder: 'Краткое описание...',
    businessAddCatalogItem: 'Добавить в каталог',
    businessSavedNotice: 'Бизнес-профиль сохранён',
    businessViewProfileAction: 'Бизнес и каталог',
    businessAutoReplyBadge: 'Автоответ',
    businessCatalogOrderAction: 'Уточнить по товару',
    businessBadge: 'Бизнес',
    linkedDevicesTitle: 'Связанные устройства',
    linkedDevicesSubtitle: 'Подключайте компьютер, планшет или другой браузер по QR-коду или ссылке.',
    linkedDevicesEmpty: 'Пока нет других связанных устройств.',
    unlinkDeviceAction: 'Отвязать',
    linkDeviceApproveTitle: 'Привязать новое устройство?',
    linkDeviceApproveConfirm: 'Привязать устройство',
    copyCodeButton: 'Скопировать код',
    codeCopiedNotice: 'Код скопирован',
    crossAppShareTitle: 'Ссылка для общения между программами',
    crossAppShareHint: 'Отправьте ссылку в Telegram, WhatsApp или любое приложение — собеседник сразу откроет чат с вами в Taj Chat.',
    personalLinkLabel: 'Ваша личная ссылка для связи',
    appLinkLabel: 'Общая ссылка на Taj Chat',
    notifAndSoundsTitle: 'Уведомления и звуки',
    notifInAppBannerLabel: 'Всплывающие уведомления в приложении',
    notifSendSoundsLabel: 'Звук отправки и реакций',
    notifVibrationLabel: 'Вибрация при уведомлении',
    notifSoundToneLabel: 'Мелодия уведомления',
    notifNewMessageFallback: 'Новое сообщение',
    testNotificationButton: 'Проверить звук и уведомление',
    testNotificationSentNotice: 'Тестовое уведомление отправлено!',
    secondaryPhoneLabel: 'Второй телефон (необязательно)',
    secondaryPhonePlaceholder: '+992 918 00 00 00',
    saveSecondaryPhoneButton: 'Сохранить второй номер',
    secondaryPhoneSavedNotice: 'Второй номер обновлён',
    addContactFindTab: 'Найти в Taj Chat',
    addContactByPhonesTab: 'С 1–2 телефонами',
    contactNameLabel: 'Имя контакта',
    contactNamePlaceholder: 'Например: Алишер',
    phone1Label: 'Телефон 1',
    phone2Label: 'Телефон 2 (необязательно)',
    savePhoneContactButton: 'Сохранить контакт',
    phoneBookContactsTitle: 'Контакты с телефонами',
    inTajChatBadge: 'В Taj Chat',
    notInTajChatBadge: 'Ещё не в Taj Chat',
    deleteContactAction: 'Удалить',
    addWithTwoPhonesButton: 'Сохранить контакт с телефонами',
    weatherOnlineLabel: 'Погода онлайн',
    weatherLoading: 'Загрузка погоды...',
    weatherError: 'Не удалось обновить погоду',
    weatherRetry: 'Повторить',
    weatherFeelsLike: 'Ощущается',
    weatherHumidity: 'Влажность',
    weatherWind: 'Ветер',
    weatherWindUnit: 'км/ч',
    weatherForecastTitle: 'Прогноз погоды онлайн',
    weatherTodayLabel: 'Сегодня',
    weatherTomorrowLabel: 'Завтра',
    weatherMyLocationBtn: 'Моё местоположение',
    weatherSearchPlaceholder: 'Поиск города (например, Душанбе, Москва)...',
    weatherQuickCitiesLabel: 'Быстрый выбор города',
    weatherGeoDenied: 'Нет доступа к геолокации. Выберите город вручную.',
    weatherSearchEmpty: 'Город не найден.',
    weatherUpdatedNow: 'Онлайн',
    birthdayLabel: 'Дата рождения',
    birthdaysTitle: 'Дни рождения',
    birthdaysSubtitle: 'Поздравляйте друзей и близких в один клик.',
    birthdaysTodaySection: 'Сегодня день рождения',
    birthdaysUpcomingSection: 'Ближайшие 30 дней',
    birthdaysAllSavedSection: 'Все сохранённые даты',
    birthdaysEmptyToday: 'Сегодня ни у кого из контактов нет дня рождения.',
    birthdaysEmptyUpcoming: 'В ближайшие 30 дней дней рождений нет.',
    birthdaysMyBirthdayTitle: 'Мой день рождения',
    birthdaysMyBirthdayHint: 'Укажите дату, чтобы друзья видели ваш праздник и поздравляли.',
    birthdaysHappyOwnBanner: 'С днём рождения! Пусть каждый день приносит радость и тепло!',
    birthdaysTodayBannerPrefix: 'Сегодня день рождения:',
    birthdaysCongratulateAction: 'Поздравить',
    birthdaysComposeTitle: 'Поздравление с днём рождения',
    birthdaysTemplateLabel: 'Готовые пожелания',
    birthdaysTemplate1: 'С днём рождения, {name}! Желаю крепкого здоровья, счастья, удачи и исполнения всех желаний!',
    birthdaysTemplate2: '{name}, поздравляю с днём рождения! Пусть в доме всегда будет тепло, радость и достаток!',
    birthdaysTemplate3: 'С праздником, {name}! Ярких побед, любви близких и отличного настроения каждый день!',
    birthdaysCustomPlaceholder: 'Напишите своё поздравление...',
    birthdaysIncludeStickerLabel: 'Добавить праздничный стикер',
    birthdaysSendGreetingButton: 'Отправить поздравление',
    birthdaysGreetingSentNotice: 'Поздравление отправлено!',
    birthdaysAddLocalTitle: 'Записать день рождения контакта',
    birthdaysSelectContactPlaceholder: 'Выберите контакт...',
    birthdaysSaveLocalButton: 'Сохранить дату',
    birthdaysRemoveLocalAction: 'Убрать',
    birthdaysTurnsAge: 'Исполняется {age}',
    birthdaysInDays: 'Через {days} дн.',
    birthdaysTodayBadge: 'Сегодня',
    birthdaysTomorrowBadge: 'Завтра',
    birthdaysSavedNotice: 'Дата рождения сохранена',
    weatherPickCityLabel: 'Город',
    birthdaysAppCongratsTitle: 'С днём рождения, {name}!',
    birthdaysAppCongratsBody: 'Taj Chat от всей души поздравляет вас с днём рождения! Желаем здоровья, счастья, тепла близких и прекрасного настроения каждый день!',
    birthdaysAppCongratsThanks: 'Спасибо!',
    birthdaysTodayFriendShort: 'Сегодня день рождения!',
    soundTones: {
      taj: 'Памир',
      pulse: 'Пульс',
      chime: 'Колокольчик',
      soft: 'Мягкий',
      melody: 'Мелодия',
    },
    emojiCategories: {
      recent: 'Недавние',
      digits: 'Цифры и символы',
      smileys: 'Смайлы и люди',
      gestures: 'Жесты',
      hearts: 'Сердца',
      animals: 'Животные',
      food: 'Еда',
      travel: 'Путешествия',
      objects: 'Предметы',
    },
    errors: {
      INVALID_USERNAME: 'Логин должен содержать 3–24 символа: латинские буквы, цифры или _.',
      INVALID_DISPLAY_NAME: 'Укажите ваше имя (от 1 до 60 символов).',
      INVALID_BIRTHDAY: 'Укажите корректную дату рождения.',
      OFFER_REQUIRED: 'Подтвердите согласие с публичной офертой и политикой конфиденциальности.',
      INVALID_PHONE: 'Введите корректный номер телефона (от 9 до 15 цифр, например +992 900 00 00 00).',
      PHONE_TAKEN: 'Этот номер уже зарегистрирован.',
      INVALID_PASSWORD: 'Пароль должен содержать минимум 6 символов.',
      INVALID_CURRENT_PASSWORD: 'Текущий пароль указан неверно.',
      PASSWORDS_MISMATCH: 'Пароли не совпадают.',
      INVALID_CODE: 'Неверный SMS-код.',
      CODE_EXPIRED: 'Срок действия кода истёк (5 минут). Запросите новый код.',
      CODE_INVALIDATED: 'Превышено число попыток (5). Запросите новый код.',
      CODE_NOT_FOUND: 'Сначала запросите SMS-код.',
      COOLDOWN_ACTIVE: 'Подождите перед повторным запросом кода.',
      RATE_LIMIT_EXCEEDED: 'Слишком много запросов. Подождите немного и попробуйте снова.',
      RATE_LIMITED_LOGIN: 'Слишком много неудачных попыток входа. Вход временно ограничен.',
      RESET_SESSION_EXPIRED: 'Время сброса пароля истекло. Начните заново.',
      USERNAME_TAKEN: 'Это имя пользователя уже занято.',
      INVALID_CREDENTIALS: 'Неверный логин, номер телефона или пароль.',
      MISSING_CREDENTIALS: 'Введите логин или номер телефона и пароль.',
      SMS_DELIVERY_FAILED: 'Не удалось отправить код. Проверьте настройки SMS-шлюза или попробуйте позже.',
      NETWORK_ERROR: 'Ошибка соединения с сервером.',
      GENERIC: 'Произошла ошибка. Попробуйте ещё раз.',
    },
  },
  tj: {
    appName: 'Taj Chat',
    tagline: 'Паёмрасони бисёрзабона барои муоширати зуд.',
    loginTab: 'Воридшавӣ',
    registerTab: 'Сабти ном',
    usernameLabel: 'Номи корбар (@username)',
    usernamePlaceholder: 'масалан, alisher_tj',
    loginIdentifierLabel: 'Номи корбар ё рақами телефон',
    loginIdentifierPlaceholder: '@alisher_tj ё +992 900 00 00 00',
    phoneLabel: 'Рақами телефон',
    phonePlaceholder: '+992 900 00 00 00',
    phoneHint: 'Рақам ба дигарон нишон дода намешавад ва барои воридшавӣ, барқарорсозӣ ва ҷустуҷӯи дақиқ истифода мешавад.',
    displayNameLabel: 'Номи шумо',
    displayNamePlaceholder: 'Алишер Назаров',
    bioLabel: 'Дар бораи худ',
    bioPlaceholder: 'Шаҳр, шавқҳо ё вазъият',
    passwordLabel: 'Рамз',
    passwordPlaceholder: 'На камтар аз 6 аломат',
    loginButton: 'Ворид шудан',
    registerButton: 'Сохтани саҳифа',
    forgotPasswordLink: 'Рамзро фаромӯш кардед?',
    resetTitle: 'Барқарорсозии рамз',
    resetStep1Hint: 'Рақами телефони ба саҳифа пайвастшударо ворид кунед. Мо рамзи 6-рақамаи SMS мефиристем.',
    sendCodeButton: 'Фиристодани рамз',
    codeSentNotice: 'Агар рақам сабт шуда бошад, рамз фиристода шуд (5 дақиқа эътибор дорад).',
    smsCodeLabel: 'Рамз аз SMS (6 рақам)',
    smsCodePlaceholder: '000000',
    verifyCodeButton: 'Тасдиқ кардани рамз',
    resendCodeButton: 'Рамзро дубора фиристодан',
    resendInSeconds: 'Фиристодани дубора пас аз',
    devSmsPreviewTitle: 'Рамзи SMS-и санҷишӣ (режими таҳия)',
    newPasswordLabel: 'Рамзи нав',
    confirmPasswordLabel: 'Рамзи навро такрор кунед',
    saveNewPasswordButton: 'Захира кардани рамзи нав',
    passwordChangedSuccess: 'Рамз иваз карда шуд',
    backToLogin: 'Бозгашт ба воридшавӣ',
    attemptsLeftLabel: 'Кӯшишҳои боқимонда:',
    secondsShort: 'с',
    authTip: 'Барои санҷиши паёмрасонӣ дар вақти воқеӣ, равзанаи дигар кушоед ва бо корбари дуюм ворид шавед.',
    chatsTab: 'Суҳбатҳо',
    contactsTab: 'Тамосҳо',
    profileTab: 'Профил',
    searchChatsPlaceholder: 'Ҷустуҷӯи суҳбат ё рақам...',
    searchContactsPlaceholder: 'Ном, @username ё рақами телефон...',
    newChatButton: 'Суҳбати нав',
    savedMessagesTitle: 'Паёмҳои захирашуда',
    savedMessagesSubtitle: 'Ёддоштҳо ва файлҳои шахсӣ',
    noChatsTitle: 'Ҳанӯз суҳбате нест',
    noChatsSubtitle: 'Аз бахши «Тамосҳо» дӯстонро ёбед ё суҳбати нав созед.',
    noContactsTitle: 'Тамос ёфт нашуд',
    noContactsSubtitle: 'Лутфан дархости дигарро санҷед.',
    selectChatTitle: 'Суҳбатро интихоб кунед',
    selectChatSubtitle: 'Паёмҳо, аксҳо ва паёмҳои овозиро дар вақти воқеӣ фиристед.',
    online: 'дар шабака',
    offline: 'берун аз шабака',
    lastSeenRecently: 'ба наздикӣ буд',
    typing: 'менависад...',
    typingOne: '{a} менависад...',
    typingTwo: '{a} ва {b} менависанд...',
    typingMany: '{a}, {b} ва боз {count} менависанд...',
    membersCount: 'иштирокчӣ',
    messagePlaceholder: 'Паём нависед...',
    sendPhoto: 'Фиристодани акс',
    recordVoice: 'Сабти паёми овозӣ',
    stopRecording: 'Фиристодани овоз',
    cancelRecording: 'Бекор кардани сабт',
    recordingVoice: 'Сабти овоз',
    voiceMessage: 'Паёми овозӣ',
    photoMessage: 'Акс',
    noMessagesYet: 'Ҳанӯз паёме нест',
    startConversationHint: 'Аввалин паёмро нависед, акс фиристед ё овоз сабт кунед.',
    deleteMessage: 'Нест кардан',
    newChatModalTitle: 'Сохтани суҳбат',
    directChatMode: 'Суҳбати шахсӣ',
    groupChatMode: 'Гурӯҳ',
    groupNameLabel: 'Номи гурӯҳ',
    groupNamePlaceholder: 'Масалан: Дӯстони Душанбе',
    selectParticipants: 'Иштирокчиёнро интихоб кунед',
    createGroupButton: 'Сохтани гурӯҳ',
    cancelButton: 'Бекор кардан',
    profileTitle: 'Профил',
    editProfile: 'Таҳрири профил',
    saveChanges: 'Захира кардан',
    profileSaved: 'Профил навсозӣ шуд',
    changePhoto: 'Иваз кардани акс',
    languageLabel: 'Забони барнома',
    russianName: 'Русский',
    tajikName: 'Тоҷикӣ',
    englishName: 'English',
    chineseName: '中文（简体）',
    logoutButton: 'Баромадан аз саҳифа',
    accountInfo: 'Маълумоти саҳифа',
    allowFindByPhoneLabel: 'Иҷозат додан маро бо рақам ёбанд',
    allowFindByPhoneHint: 'Дигарон метавонанд профили шуморо бо рақами дақиқ ёбанд. Худи рақам пинҳон мемонад.',
    bindPhoneButton: 'Тасдиқи рақам бо SMS',
    phoneVerifiedBadge: 'Тасдиқ шудааст',
    phoneBindSuccess: 'Рақами телефон тасдиқ ва пайваст карда шуд',
    missingPhoneBanner: 'Барои барқарорсозии дастрасӣ дар профил рақами телефонро илова ва тасдиқ кунед.',
    addPhoneAction: 'Илова кардан',
    dbReadyNote: 'Сервери вақти воқеӣ (WebSocket + REST API) бо қабати адаптери БД пайваст аст ва барои PostgreSQL ё Firebase омода мебошад.',
    micPermissionError: 'Ба микрофон иҷозат нест. Лутфан дар танзимоти браузер иҷозат диҳед.',
    uploadError: 'Боргузории файл нашуд. Формат ва андозаро (то 10 МБ) санҷед.',
    photoCaptionPlaceholder: 'Шарҳ илова кунед (ихтиёрӣ)...',
    sendAsFileAction: 'Ҳамчун файл фиристодан',
    originalQualityBadge: 'Сифати аслӣ',
    openOriginalAction: 'Аслашро кушодан',
    downloadOriginalAction: 'Аслашро боргирӣ кардан',
    fileTooLargeError: 'Файл хеле калон аст. Андозаи ниҳоӣ — 50 МБ.',
    unsupportedFileTypeError: 'Ин намуди файл дастгирӣ намешавад. Сурат, видео ё ҳуҷҷат (PDF, DOCX, XLSX, TXT, ZIP) интихоб кунед.',
    fileEmptyError: 'Файли интихобшуда холӣ аст.',
    fileMessageLabel: 'Файл',
    fileCaptionPlaceholder: 'Шарҳ ба файл (ихтиёрӣ)...',
    attachMenuLabel: 'Пайваст кардан',
    geolocationAction: 'Геолокатсия',
    geolocationModalTitle: 'Маконро фиристед?',
    geolocationLoading: 'Муайянкунии макон…',
    geolocationAddressLoading: 'Муайянкунии номи макон…',
    geolocationAddressUnknown: 'Номи макон муайян нашуд — координатаҳо фиристода мешаванд',
    geolocationCoordinatesLabel: 'Координатаҳо',
    geolocationAccuracyLabel: 'Дақиқӣ',
    geolocationConfirmSend: 'Фиристодани нуқта',
    geolocationPermissionDenied: 'Дастрасӣ ба макон манъ аст. Дар танзимоти браузер иҷозат диҳед ва боз кӯшиш кунед.',
    geolocationUnavailable: 'Маконёбӣ дар ин дастгоҳ ё браузер дастрас нест.',
    geolocationTimeout: 'Вақти муайянкунии макон ба охир расид. Боз кӯшиш кунед.',
    locationMessageLabel: 'Макон',
    openOnMapAction: 'Дар харита кушодан',
    geolocationCaptionPlaceholder: 'Шарҳ ба макон (ихтиёрӣ)...',
    sendButton: 'Фиристодан',
    closeButton: 'Пӯшидан',
    backButton: 'Ба қафо',
    today: 'Имрӯз',
    yesterday: 'Дирӯз',
    startChatAction: 'Навиштан',
    addToContactsAction: 'Ба тамосҳо илова кардан',
    inContactsBadge: 'Дар тамосҳо',
    savedContactsSectionTitle: 'Тамосҳои ман',
    otherUsersSectionTitle: 'Ҳамаи корбарон',
    addContactButton: 'Иловаи тамос',
    addContactModalSubtitle: 'Одамро бо ном, @username ё рақами телефон ёбед ва «Ба тамосҳо илова кардан»-ро пахш кунед.',
    refreshContactsAction: 'Навсозӣ',
    noSavedContactsHint: 'Дӯстонро бо тугмаи «Иловаи тамос» ё аз рӯйхати поён илова кунед — онҳо ҳамеша дар ин ҷо нишон дода мешаванд.',
    showAllContactsAction: 'Нишон додани ҳама',
    phoneNotFoundTitle: 'Корбар бо ин рақам ёфт нашуд. Шояд ӯ ҳанӯз сабти ном нашудааст.',
    phoneSearchSectionTitle: 'Санҷиши рақам дар Taj Chat',
    phoneSearchRegistered: 'Дар Taj Chat сабти ном шудааст',
    phoneSearchYourNumber: 'Ин рақами шумост — дар Taj Chat сабт шудааст',
    phoneSearchNotRegistered: 'Дар Taj Chat сабти ном нашудааст',
    phoneSearchEnterMore: 'Рақами пурраро ворид кунед (ҳадди ақал 9 рақам)',
    phoneSearchOpenChat: 'Навиштан',
    inviteToTajChatButton: 'Ба Taj Chat даъват кардан',
    inviteShareText: 'Салом! Ба ман дар Taj Chat ҳамроҳ шав — паёмрасони зуд барои суҳбат ва зангҳо:',
    inviteCopiedNotice: 'Даъватнома ва пайванд нусхабардорӣ шуд',
    shareInviteTitle: 'Мубодилаи даъватнома',
    copyInviteButton: 'Нусхабардории даъватнома',
    chatSettingsTitle: 'Танзимоти суҳбат',
    hideChatAction: 'Пинҳон кардани суҳбат',
    hideChatConfirmMessage: 'Ин суҳбатро пинҳон кунед? Онро дар танзимот барқарор кардан мумкин аст',
    hiddenChatsTitle: 'Суҳбатҳои пинҳоншуда',
    hiddenChatsSubtitle: 'Суҳбатҳои пинҳоншуда дар рӯйхати асосӣ нишон дода намешаванд, аммо паёмҳо ва зангҳо нигоҳ дошта мешаванд.',
    noHiddenChats: 'Суҳбатҳои пинҳоншуда нест',
    unhideChatAction: 'Боз нишон додан',
    translateBarTitle: 'Тарҷумаи паёмҳо',
    autoTranslateToggle: 'Тарҷумаи худкори паёмҳо',
    translationTargetLabel: 'Тарҷума ба',
    translationPrefix: 'Тарҷума:',
    translatingStatus: 'Тарҷума…',
    translationFailed: 'Тарҷума нашуд',
    translationNotConfigured: 'Барои тарҷума серверро оғоз кунед ва калиди API-ро нишон диҳед.',
    translationTemporarilyUnavailable: 'Тарҷума муваққатан дастнорас аст',
    translateAction: 'Тарҷума кардан',
    speakTranslationAction: 'Садо додан',
    stopSpeakingAction: 'Қатъ кардан',
    speakingLoadingStatus: 'Омодасозии садо…',
    ttsUnavailableNotice: 'Садодиҳӣ муваққатан дастнорас аст',
    blockedContactStatus: 'Тамос масдуд аст',
    blockContactAction: 'Масдуд кардани тамос',
    unblockContactAction: 'Аз масдуд баровардан',
    blockConfirmMessage: 'Ин тамосро масдуд кунед? Шумо ба ӯ паём фиристода наметавонед ва паёму огоҳиҳои наваш пинҳон карда мешаванд.',
    unblockConfirmMessage: 'Ин тамосро аз масдуд бароред? Шумо метавонед дубора паём фиристед ва огоҳиҳо бигиред.',
    blockedComposerNotice: 'Тамос масдуд аст. Барои фиристодани паём ӯро аз масдуд бароред.',
    directoryContactLabel: 'Ҷамъият',
    callVoiceButton: 'Занг задан',
    callVideoButton: 'Занги видеоӣ',
    callingStatus: 'Занг зада мешавад...',
    incomingVoiceCall: 'Занги овозии воридотӣ',
    incomingVideoCall: 'Занги видеоии воридотӣ',
    acceptCall: 'Қабул кардан',
    declineCall: 'Рад кардан',
    cancelCall: 'Бекор кардан',
    endCall: 'Анҷом додан',
    muteMic: 'Хомӯш кардани микрофон',
    unmuteMic: 'Фаъол кардани микрофон',
    disableCamera: 'Хомӯш кардани камера',
    enableCamera: 'Фаъол кардани камера',
    switchCamera: 'Иваз кардани камера',
    speakerphone: 'Баландгӯяк',
    videoEffectsButton: 'Эффектҳо',
    videoEffectsTitle: 'Эффектҳои видео',
    effectNone: 'Бе эффект',
    effectBlur: 'Хира кардани замина',
    effectGrayscale: 'Сиёҳу сафед',
    effectSepia: 'Сепия',
    effectMirror: 'Оинагӣ',
    disableEffectButton: 'Хомӯш кардани эффект',
    callNoAnswer: 'Ҷавоб нест',
    callUserOffline: 'Корбар дар шабака нест',
    callUserBusy: 'Банд аст',
    callRejected: 'Занг рад карда шуд',
    callEnded: 'Занг анҷом ёфт',
    callConnecting: 'Пайвастшавӣ...',
    callPermissionTitle: 'Иҷозат ба микрофон ва камера лозим аст',
    callPermissionBodyMic: 'Барои зангҳои овозӣ лутфан дастрасӣ ба микрофонро иҷозат диҳед.',
    callPermissionBodyCamMic: 'Барои зангҳои видеоӣ лутфан дастрасӣ ба камера ва микрофонро иҷозат диҳед.',
    callPermissionHttpsHint: 'Дар браузер зангҳо танҳо тавассути пайвасти амни HTTPS кор мекунанд.',
    callPermissionSteps:
      'Тарзи фаъолсозӣ: дар сатри суроғаи браузер ба нишонаи қулф (ё танзимот) пахш кунед → «Иҷозатҳо» → «Микрофон» ва «Камера»-ро фаъол намоед ва саҳифаро навсозӣ кунед. Дар телефон инчунин Танзимот → Барномаҳо → Браузер → Иҷозатҳоро санҷед.',
    tryAgainButton: 'Боз кӯшиш кардан',
    callHistoryVoice: 'Занги овозӣ',
    callHistoryVideo: 'Занги видеоӣ',
    callHistoryMissed: 'Занги беҷавоб',
    minShort: 'дақ',
    secShort: 'с',
    emojiButtonLabel: 'Эмодзи',
    emojiSearchPlaceholder: 'Ҷустуҷӯи эмодзи...',
    emojiNoResults: 'Эмодзи ёфт нашуд',
    emojiRecentEmpty: 'Дар ин ҷо эмодзиҳои охирин нишон дода мешаванд',
    addReactionLabel: 'Илова кардани реаксия',
    moreReactionsLabel: 'Эмодзиҳои дигар',
    callsTab: 'Зангҳо',
    noCallsTitle: 'Ҳанӯз занге нест',
    noCallsSubtitle: 'Таърихи зангҳои овозӣ ва видеоӣ дар ин ҷо пайдо мешавад.',
    callOutgoing: 'Бароянда',
    callIncoming: 'Даромада',
    themeLabel: 'Мавзӯи барнома',
    themeDark: 'Торик',
    themeLight: 'Равшан',
    msgStatusSent: 'Фиристода шуд',
    msgStatusDelivered: 'Расонида шуд',
    msgStatusRead: 'Хонда шуд',
    notifPromptTitle: 'Огоҳиҳои Taj Chat',
    notifPromptBody: 'Огоҳиҳоро фаъол кунед, то паёмҳо ва зангҳоро аз даст надиҳед',
    notifEnableButton: 'Фаъол кардан',
    notifLaterButton: 'Баъдтар',
    notificationsTitle: 'Огоҳиҳо',
    notifMessagesLabel: 'Паёмҳо',
    notifCallsLabel: 'Зангҳо',
    notifSoundLabel: 'Овоз',
    notifShowTextLabel: 'Нишон додани матни паём',
    notifShowTextHint: 'Агар хомӯш бошад, дар огоҳӣ танҳо «Паёми нав» нишон дода мешавад.',
    notifActiveBadge: 'Push фаъол аст',
    notifEnableNow: 'Фаъол кардани push-огоҳиҳо',
    notifDeniedHint:
      'Огоҳиҳо дар танзимоти браузер манъ шудаанд. Барои фаъолсозӣ: ба нишонаи қулф (ё танзимот) дар сатри суроғаи сомона пахш кунед → «Иҷозатҳо» → «Огоҳиҳо» → «Иҷозат додан», сипас саҳифаро навсозӣ кунед.',
    notifUnsupportedNote:
      'Push-огоҳиҳо дар ин муҳит дастрас нестанд (пайвасти амни HTTPS ва дастгирии Service Worker лозим аст).',
    installSectionTitle: 'Зеркашии барнома',
    installSectionHint: 'Taj Chat-ро ба телефон ё компютер насб кунед, то зуд кушода шавад ва огоҳиҳо бигирад.',
    installAppButton: 'Скачать / Насб кардан',
    installInstalledBadge: 'Насб шудааст',
    installIosHint: 'Тугмаи «Мубодила»-ро пахш кунед, сипас «Ба экрани асосӣ»',
    installIosSteps:
      'Дар iPhone ва iPad push-огоҳиҳо пас аз илова кардан ба экрани асосӣ кор мекунанд: менюи Safari («Мубодила» дар поёни экран)-ро кушоед ва «Ба экрани асосӣ»-ро интихоб кунед.',
    installModalTitle: 'Зеркашии Taj Chat',
    installModalAndroidSteps:
      'Менюи браузерро (⋮ дар кунҷи рости боло) кушоед ва «Насб кардани барнома» ё «Ба экрани асосӣ»-ро интихоб кунед.',
    installModalDesktopSteps:
      'Нишонаи насбро дар тарафи рости сатри суроға пахш кунед ё менюи (⋮) → «Насби Taj Chat»-ро интихоб кунед.',
    installModalOpenInBrowserNote:
      'Агар сомона дар дохили Telegram ё барномаи дигар кушода бошад, аввал онро дар Safari ё Chrome кушоед.',
    replyAction: 'Ҷавоб додан',
    replyingToLabel: 'Ҷавоб ба',
    replyPhotoLabel: 'Акс',
    replyVoiceLabel: 'Паёми овозӣ',
    replyFileLabel: 'Файл',
    replyLocationLabel: 'Макон',
    editMessageAction: 'Таҳрир кардан',
    editingMessageLabel: 'Таҳрири паём',
    editedBadge: 'таҳрир шуд',
    saveEditButton: 'Захира кардан',
    forwardAction: 'Интиқол додан',
    forwardModalTitle: 'Интиқоли паём',
    forwardSelectChatsHint: 'Суҳбатҳоро барои интиқол интихоб кунед',
    forwardedFromLabel: 'Интиқол аз',
    forwardConfirmButton: 'Интиқол додан',
    forwardedNotice: 'Паём интиқол дода шуд',
    searchInChatPlaceholder: 'Ҷустуҷӯ дар суҳбат...',
    searchInChatLabel: 'Ҷустуҷӯи паёмҳо',
    searchNoMatches: 'Натиҷа ёфт нашуд',
    pinMessageAction: 'Дар суҳбат часпондан',
    unpinMessageAction: 'Ҷудо кардан',
    pinnedMessageLabel: 'Паёми часпондашуда',
    pinChatAction: 'Суҳбатро часпондан',
    unpinChatAction: 'Суҳбатро ҷудо кардан',
    chatActionPinContact: 'Часпондани тамос',
    chatActionUnpinContact: 'Ҷудо кардани тамос',
    chatActionHide: 'Пинҳон кардани тамос',
    chatActionForward: 'Ирсол кардан',
    chatActionReply: 'Ҷавоб додан',
    chatActionDelete: 'Нест кардан',
    chatActionCopied: 'Барои ирсол нусха шуд',
    documentMessageLabel: 'Ҳуҷҷат',
    transcribeVoiceAction: 'Ба матн табдил додан',
    transcribingVoiceStatus: 'Табдилдиҳӣ…',
    voiceTranscriptLabel: 'Матн:',
    voiceTranscriptEmpty: 'Сухан шинохта нашуд',
    transcribeUnavailableNotice: 'Табдили овоз муваққатан дастнорас аст',
    groupManageTitle: 'Идоракунии гурӯҳ',
    groupTitleLabel: 'Номи гурӯҳ',
    saveGroupTitleButton: 'Захира кардани ном',
    addMembersAction: 'Иловаи иштирокчиён',
    addMembersModalTitle: 'Ба гурӯҳ илова кардан',
    removeMemberAction: 'Хориҷ кардан',
    leaveGroupAction: 'Тарк кардани гурӯҳ',
    leaveGroupConfirm: 'Оё шумо мутмаин ҳастед, ки мехоҳед ин гурӯҳро тарк кунед?',
    groupCreatorBadge: 'Созанда',
    groupInvitePrivacyError: 'Корбар даъват ба гурӯҳро дар танзимоти махфият манъ кардааст.',
    noAvailableMembers: 'Тамосҳои дастрас барои илова нест',
    privacySettingsTitle: 'Махфият',
    privacyShowLastSeenLabel: 'Кӣ вазъ ва вақти охиринро мебинад',
    privacyAllowCallsLabel: 'Кӣ метавонад ба ман занг занад',
    privacyAllowGroupInvitesLabel: 'Кӣ метавонад маро ба гурӯҳ илова кунад',
    privacyEveryone: 'Ҳама',
    privacyContacts: 'Тамосҳои ман',
    privacyNobody: 'Ҳеҷ кас',
    appearanceSettingsTitle: 'Ороиши суҳбатҳо',
    wallpaperLabel: 'Заминаи суҳбат',
    wallpaperDefault: 'Классикӣ',
    wallpaperAurora: 'Шафақи шимолӣ',
    wallpaperMidnight: 'Нимашаб',
    wallpaperEmerald: 'Зумуррад',
    wallpaperWarm: 'Ғуруби гарм',
    fontSizeLabel: 'Андозаи матни паёмҳо',
    fontSizeSmall: 'Хурд',
    fontSizeMedium: 'Миёна',
    fontSizeLarge: 'Калон',
    showWatermarkLabel: 'Акси ҳамсуҳбат дар заминаи суҳбат',
    showWatermarkHint: 'Нишон додани акси нимшаффофи тамос дар маркази равзанаи суҳбат.',
    folderAll: 'Ҳама',
    folderDirect: 'Шахсӣ',
    folderGroups: 'Гурӯҳҳо',
    folderUnread: 'Нохонда',
    muteChatAction: 'Хомӯш кардани садо',
    unmuteChatAction: 'Фаъол кардани садо',
    chatMutedBadge: 'Бе садо',
    pollAction: 'Пурсиш',
    createPollTitle: 'Сохтани пурсиш',
    pollQuestionLabel: 'Савол',
    pollQuestionPlaceholder: 'Масалан: Соати чанд вомехӯрем?',
    pollOptionsLabel: 'Интихобҳо',
    pollOptionPlaceholder: 'Интихоб',
    pollAddOption: 'Илова кардани интихоб',
    pollMultiChoiceLabel: 'Иҷозати интихоби якчанд ҷавоб',
    pollCreateButton: 'Нашр кардани пурсиш',
    pollVotesCount: 'овоз',
    pollMessageLabel: 'Пурсиш',
    disappearingTitle: 'Паёмҳои нестшаванда',
    disappearingOff: 'Хомӯш',
    disappearing24h: '24 соат',
    disappearing7d: '7 рӯз',
    disappearingNotice: 'Ҳазфи худкори паёмҳо:',
    shareScreenAction: 'Экран',
    stopScreenShareAction: 'Қатъи экран',
    screenSharingBadge: 'Намоиши экран',
    groupCallVoiceButton: 'Занги гурӯҳӣ',
    groupCallVideoButton: 'Видеои гурӯҳӣ',
    groupCallTitle: 'Занги гурӯҳӣ',
    groupCallJoinButton: 'Ҳамроҳ шудан',
    groupCallLeaveButton: 'Баромадан',
    groupCallActiveBanner: 'Занги гурӯҳӣ идома дорад',
    groupCallParticipantsCount: 'нафар',
    incomingGroupCall: 'Даъват ба занги гурӯҳӣ',
    storiesTitle: 'Ҳикояҳо',
    myStoryLabel: 'Ҳикояи ман',
    addStoryButton: 'Илова',
    storyTextTab: 'Матн',
    storyPhotoTab: 'Акс',
    storyTextPlaceholder: 'Бо хабар ё вазъияти 24-соата мубодила кунед...',
    storyPublishButton: 'Нашр барои 24 соат',
    storyEmptyHint: 'Ба дӯстон нақл кунед, ки рӯзатон чӣ гуна мегузарад',
    storyViewedBy: 'Диданд:',
    deleteStoryAction: 'Нест кардани ҳикоя',
    storyJustNow: 'ҳозир',
    pinLockTitle: 'Қулфи PIN-рамз',
    pinLockHint: 'Дастрасиро ба суҳбатҳо дар ин дастгоҳ бо рамзи 4-рақама муҳофизат кунед.',
    pinEnableButton: 'Гузоштани PIN',
    pinChangeButton: 'Иваз кардани PIN',
    pinDisableButton: 'Хомӯш кардани PIN',
    pinEnterTitle: 'PIN-рамзро ворид кунед',
    pinSetNewTitle: 'PIN-и 4-рақама созед',
    pinConfirmTitle: 'PIN-ро такрор кунед',
    pinWrongCode: 'PIN-рамзи нодуруст',
    pinMismatch: 'Рамзҳо мувофиқат намекунанд, боз кӯшиш кунед',
    pinEnabledBadge: 'Ҳифозат фаъол аст',
    lockAppNowButton: 'Ҳозир қулф кардан',
    pinDisabledNotice: 'PIN-рамз хомӯш карда шуд',
    appIconTitle: 'Ранги нишонаи Taj Chat',
    appIconSubtitle: 'Намуди нишонаи барномаро интихоб кунед (#1–#7 ё классикӣ).',
    appIconDefault: 'Классикӣ',
    appIconVariant1: '#1 Нилгун ва наъно',
    appIconVariant2: '#2 Фирӯза ва кабуд',
    appIconVariant3: '#3 Зумуррад ва лимӯӣ',
    appIconVariant4: '#4 Марҷон ва кабуд',
    appIconVariant5: '#5 Мандарин ва бунафш',
    appIconVariant6: '#6 Графит ва зумуррад',
    appIconVariant7: '#7 Каҳрабо ва гулобӣ',
    cloudSyncTitle: 'Ҳамоҳангсозии абрӣ (Google)',
    cloudSyncHint: 'Забон, ороиш, ранги нишона ва танзимотро дар абр нигоҳ доред.',
    cloudSyncConnectButton: 'Воридшавӣ тавассути Google',
    cloudSyncNowButton: 'Дар абр захира кардан',
    cloudSyncRestoreButton: 'Аз абр барқарор кардан',
    cloudSyncDisconnectButton: 'Қатъ кардан',
    cloudSyncSavedNotice: 'Танзимот дар абр захира шуд',
    cloudSyncRestoredNotice: 'Танзимот аз абр барқарор шуд',
    cloudSyncEmptyNotice: 'Дар абр танзимоти захирашуда ёфт нашуд',
    cloudSyncErrorNotice: 'Ҳамоҳангсозӣ муяссар нашуд',
    accountSecurityTitle: 'Ҳифозати ҳисоб ва сеансҳо',
    accountSecurityHint: 'Рамзро иваз кунед ва ҳамаи дигар дастгоҳҳои фаъолро фавран қатъ намоед.',
    changePasswordButton: 'Иваз кардани рамз',
    currentPasswordLabel: 'Рамзи ҷорӣ',
    accountNewPasswordLabel: 'Рамзи нав',
    confirmNewPasswordLabel: 'Рамзи навро такрор кунед',
    accountSavePasswordButton: 'Навсозии рамз',
    passwordUpdatedNotice: 'Рамз нав шуд, сеансҳои кӯҳна қатъ гардиданд',
    logoutOtherSessionsButton: 'Қатъ кардани ҳамаи сеансҳои дигар',
    logoutOtherSessionsNotice: 'Ҳамаи дигар сеансҳо ва дастгоҳҳо хомӯш шуданд',
    channelChatMode: 'Канал',
    createChannelButton: 'Сохтани канал',
    channelNamePlaceholder: 'Номи канал',
    channelBadge: 'Канал',
    channelReadOnlyNotice: 'Дар ин канал танҳо маъмурон паём навишта метавонанд',
    channelSubscribersCount: 'обуначӣ',
    channelPostForbiddenError: 'Танҳо маъмурони канал метавонанд паём нашр кунанд.',
    adminBadge: 'Маъмур',
    promoteAdminAction: 'Маъмур таъин кардан',
    demoteAdminAction: 'Аз маъмурӣ гирифтан',
    onlyAdminsEditToggle: 'Танҳо маъмурон номро иваз мекунанд',
    onlyAdminsInviteToggle: 'Танҳо маъмурон аъзо илова мекунанд',
    sharedMediaButton: 'Медиа ва пайвандҳо',
    sharedMediaTitle: 'Медиа ва пайвандҳои умумӣ',
    mediaTabVisual: 'Аксҳо',
    mediaTabVoice: 'Овозӣ',
    mediaTabFiles: 'Файлҳо',
    mediaTabLinks: 'Пайвандҳо',
    mediaTabEmpty: 'Дар ин бахш ҳоло чизе нест',
    scheduleSendButton: 'Банақшагирии ирсол',
    scheduledModalTitle: 'Паёмҳои ба таъхир гузошташуда',
    scheduleDateTimeLabel: 'Сана ва вақти ирсол',
    scheduleConfirmButton: 'Ба нақша гирифтан',
    scheduledEmpty: 'Паёмҳои ба нақша гирифташуда нестанд',
    schedulePreset15m: 'Баъди 15 дақ',
    schedulePreset1h: 'Баъди 1 соат',
    schedulePresetTomorrow: 'Пагоҳ 09:00',
    scheduledAddedNotice: 'Паём ба нақша гирифта шуд',
    scheduledInvalidTimeNotice: 'Вақтро ақаллан 1 дақиқа баъд аз ҳозир интихоб кунед',
    emojiTabLabel: 'Эмодзи',
    stickerTabLabel: 'Стикерҳо',
    gifTabLabel: 'GIF',
    stickerMessageLabel: 'Стикер',
    aiSummaryButton: 'Хулосаи кӯтоҳ (AI)',
    aiSummaryTitle: 'Хулосаи кӯтоҳи суҳбат',
    aiSummaryRecentTab: 'Паёмҳои охирин',
    aiSummaryUnreadTab: 'Нохонда',
    aiSummaryLoading: 'Паёмҳо таҳлил мешаванд…',
    aiSummaryUnavailable: 'Хизмати хулосасозии AI муваққатан дастнорас аст.',
    aiSummaryEmpty: 'Барои таҳлил паёмҳои матнӣ нестанд.',
    aiSummaryMessagesCount: 'Паёмҳои таҳлилшуда:',
    exportChatTitle: 'Содироти таърихи суҳбат',
    exportChatTxtButton: 'Боргирии .TXT',
    exportChatJsonButton: 'Боргирии .JSON',
    biometricTitle: 'Биометрия / Passkey',
    biometricHint: 'Барномаро тавассути Face ID, Touch ID ё изи ангушт кушоед.',
    biometricEnableButton: 'Фаъолсозии биометрия',
    biometricDisableButton: 'Хомӯш кардани биометрия',
    biometricUnlockButton: 'Кушодан бо биометрия',
    biometricEnabledBadge: 'Биометрия фаъол аст',
    biometricUnavailableNotice: 'Биометрия дар ин браузер дастнорас аст.',
    biometricFailedNotice: 'Тасдиқи биометрӣ нашуд. PIN-рамзро ворид кунед.',
    legalSectionTitle: 'Қоидаҳо ва нест кардани ҳисоб',
    privacyPolicyLink: 'Сиёсати махфият',
    termsOfServiceLink: 'Шартҳои истифода',
    offerLink: 'Офертаи оммавӣ',
    deleteAccountLink: 'Нест кардани ҳисоб ва маълумот',
    deleteAccountTitle: 'Нест кардани ҳисоб барои ҳамеша',
    deleteAccountHint: 'Профил, тамосҳо, суҳбатҳои шахсӣ, танзимоти огоҳиномаҳо ва ҷаласаҳо бе бозгашт нест карда мешаванд.',
    deleteAccountButton: 'Нест кардани ҳисоб',
    deleteAccountConfirmHint: 'Барои тасдиқ рамзи ҷории худро ворид кунед. Ин амал бебозгашт аст.',
    deleteAccountPasswordPlaceholder: 'Рамзи ҷорӣ',
    deleteAccountSuccess: 'Ҳисоб ва маълумоти алоқаманди шумо пурра нест карда шуданд.',
    backToAppButton: 'Бозгашт ба Taj Chat',
    copyPublicUrlButton: 'Нусхабардории пайванд',
    releaseUrlsLabel: 'Пайвандҳои оммавӣ барои Google Play Console',
    createStickerButton: 'Сохтани стикер',
    createStickerTitle: 'Созандаи стикерҳо',
    myStickersSection: 'Стикерҳои ман',
    stickerChoosePhoto: 'Интихоби акс',
    stickerChangePhoto: 'Акси дигар',
    stickerRemovePhoto: 'Бе акс',
    stickerShapeLabel: 'Шакл',
    stickerShapeSquare: 'Чоркунҷа',
    stickerShapeCircle: 'Доира',
    stickerShapeHeart: 'Дил',
    stickerShapeStar: 'Ситора',
    stickerRemoveBgLabel: 'Тозакунии замина',
    stickerBgToleranceLabel: 'Ҳассосият',
    stickerOutlineLabel: 'Ҳошия',
    stickerOutlineWhite: 'Сафед',
    stickerOutlinePurple: 'Бунафш',
    stickerOutlineNone: 'Нест',
    stickerTextPlaceholder: 'Матн дар стикер (ихтиёрӣ)...',
    stickerLabelPlaceholder: 'Ном барои ҷустуҷӯ...',
    stickerZoomLabel: 'Андоза',
    stickerDragHint: 'Аксро бо ангушт ё муш ҳаракат диҳед',
    stickerSaveAction: 'Захира',
    stickerSaveAndSendAction: 'Фиристодани стикер',
    stickerLimitError: 'Ҳадди ниҳоӣ (50 стикер) пур шуд.',
    deleteCustomStickerLabel: 'Нест кардани стикер',
    stickerChooseVideo: 'Интихоби видео',
    stickerRemoveVideo: 'Нест кардани видео',
    stickerVideoTrimLabel: 'Буридани қисм',
    stickerVideoStartLabel: 'Оғоз',
    stickerVideoDurationLabel: 'Давомнокӣ',
    stickerVideoRendering: 'Омодасозии стикер...',
    stickerVideoUnsupportedError: 'Видеоро дар ин браузер коркард кардан нашуд. Дигар видео (MP4/WebM)-ро санҷед.',
    stickerVideoTooShortHint: 'Қисми аз 0.6 то 3.5 сонияро интихоб кунед',
    recordVideoNote: 'Сабти видеокружок',
    videoNoteMessage: 'Видеокружок',
    replyVideoNoteLabel: 'Видеопаём',
    videoNoteRecordingHint: 'Сабти кружок · то 60 сония',
    videoNoteFlipCamera: 'Ивази камера',
    videoNoteCamPermissionError: 'Дастрасӣ ба камера ё микрофон нест. Дар танзимоти браузер иҷозат диҳед.',
    videoNoteUnsupportedError: 'Сабти видеопаём дар ин браузер дастгирӣ намешавад.',
    folderArchive: 'Бойгонӣ',
    archiveChatAction: 'Ба бойгонӣ',
    unarchiveChatAction: 'Аз бойгонӣ',
    archiveChatConfirmMessage: 'Ин суҳбатро ба бойгонӣ гузаронем? Паёмҳо, тамосҳо ва зангҳо нигоҳ дошта мешаванд.',
    archivedChatsEmpty: 'Дар бойгонӣ ҳоло чизе нест. Барои пинҳон кардан тугмаи бойгониро дар суҳбат пахш кунед.',
    blockedListTitle: 'Рӯйхати сиёҳ',
    blockedListHint: 'Тамосҳои басташуда наметавонанд ба шумо занг зананд ё паём фиристанд.',
    blockedListEmpty: 'Дар рӯйхати сиёҳ ҳеҷ кас нест.',
    activeSessionsTitle: 'Ҷаласаҳо ва дастгоҳҳои фаъол',
    activeSessionsHint: 'Дастгоҳҳои пайвастшударо идора кунед ва воридшавии ношиносро қатъ намоед.',
    sessionCurrentBadge: 'Ин дастгоҳ',
    terminateSessionAction: 'Қатъ кардан',
    sessionTerminatedNotice: 'Ҷаласа қатъ карда шуд',
    sessionLastActiveLabel: 'Фаъолият:',
    helpFeedbackTitle: 'Кумак ва фикру мулоҳиза',
    helpFeedbackHint: 'Ҷавоб ба саволҳои маъмул, фиристодани мулоҳиза ва тамос бо дастгирӣ.',
    helpFeedbackOpenButton: 'Кушодани кумак ва мулоҳиза',
    helpFaqTab: 'Саволҳо (FAQ)',
    helpFeedbackTab: 'Фиристодани назар',
    faq1Q: 'Паёмҳои овозӣ ва видеокружок чӣ тавр кор мекунанд?',
    faq1A: 'Ба нишонаи микрофон ё камера дар сатри паём пахш кунед. Видеокружок то 60 сония сабт шуда, бо пахш кардан дар дохили чат намоиш меёбад.',
    faq2Q: 'Чӣ тавр аз акс ё видео стикер сохтан мумкин аст?',
    faq2A: 'Панели эмодзи → «Стикерҳо» → «Сохтани стикер»-ро кушоед. Метавонед заминаи аксро тоза кунед ё қисми кӯтоҳи видеоро буред.',
    faq3Q: 'Тарҷумаи паёмҳоро чӣ тавр фаъол кунам?',
    faq3A: 'Дар болои суҳбат панели тарҷумаро кушоед ё дар менюи паём «Тарҷума»-ро интихоб кунед (тоҷикӣ, русӣ, англисӣ, хитойӣ).',
    faq4Q: 'Чӣ тавр барномаро бо рамз муҳофизат кунам?',
    faq4A: 'Дар бахши Профил «PIN-рамз барои вуруд» ва агар дастгирӣ шавад биометрияро фаъол намоед.',
    faq5Q: 'Бойгонӣ ва рӯйхати сиёҳ чӣ кор мекунанд?',
    faq5A: 'Бойгонӣ суҳбатро бе нест кардани таърих пинҳон мекунад. Рӯйхати сиёҳ паёмҳо ва зангҳои тамосро мебандад.',
    feedbackCategoryLabel: 'Навъи муроҷиат',
    feedbackCatBug: 'Хатогӣ',
    feedbackCatIdea: 'Пешниҳод',
    feedbackCatQuestion: 'Савол',
    feedbackCatOther: 'Дигар',
    feedbackSubjectLabel: 'Сарлавҳа',
    feedbackSubjectPlaceholder: 'Мавзуъро кӯтоҳ нависед...',
    feedbackMessageLabel: 'Паёми муфассал',
    feedbackMessagePlaceholder: 'Фикри худ ё хатогии мушоҳидашударо тавсиф кунед...',
    feedbackRatingLabel: 'Баҳои шумо ба барнома',
    feedbackSubmitButton: 'Фиристодани назар',
    feedbackSubmittedNotice: 'Ташаккур! Фикри шумо сабт шуда ба гурӯҳи Taj Chat расид.',
    feedbackHistoryTitle: 'Муроҷиатҳои ман',
    feedbackSupportEmailLabel: 'Почтаи дастгирӣ:',
    offlineBannerTitle: 'Пайвасти интернет нест',
    offlineBannerHint: 'Шумо метавонед чатҳои боршударо хонед. Фиристодан пас аз пайвастшавӣ барқарор мешавад.',
    onlineRestoredNotice: 'Пайвастшавӣ ба интернет барқарор шуд',
    pwaUpdateTitle: 'Нусхаи нави Taj Chat дастрас аст',
    pwaUpdateHint: 'Барои гирифтани имкониятҳои нав барномаро навсозӣ кунед.',
    pwaUpdateButton: 'Навсозӣ',
    pwaUpdateAppAction: 'Навсозии барнома',
    pwaCheckUpdateButton: 'Санҷиши навсозӣ',
    pwaCheckingUpdateNotice: 'Санҷиши навсозӣ...',
    pwaUpToDateNotice: 'Нусхаи охирини барнома насб шудааст',
    pwaOfflineSendError: 'Интернет нест. Барои фиристодан ба шабака пайваст шавед.',
    qrInviteTitle: 'QR-рамз ва пайванд',
    myQrCodeTitle: 'QR-рамз ва пайванди ман',
    myQrCodeHint: 'QR-рамзро нишон диҳед ё пайвандро фиристед, то шуморо дар Taj Chat зуд пайдо кунанд.',
    myQrOpenButton: 'QR-рамзи ман',
    groupInviteTitle: 'Даъват тавассути пайванд ва QR',
    groupInviteHint: 'Пайванд ё QR-рамзро барои воридшавии зуд ба чат мубодила кунед.',
    qrOpenButton: 'QR ва пайванд',
    generateInviteButton: 'Сохтани пайванд',
    resetInviteButton: 'Навсозии пайванд',
    revokeInviteButton: 'Бекор кардан',
    copyLinkButton: 'Нусхабардории пайванд',
    linkCopiedNotice: 'Пайванд нусхабардорӣ шуд',
    joinGroupTitle: 'Даъват ба чат',
    joinGroupAction: 'Ҳамроҳ шудан',
    joinMembersCount: 'иштирокчиён',
    inviteInvalidNotice: 'Пайванди даъват нодуруст ё бекор шудааст.',
    openProfileAction: 'Паём навиштан',
    globalSearchMessagesTitle: 'Паёмҳои ёфтшуда',
    globalSearchNoMessages: 'Дар паёмҳо чизе ёфт нашуд',
    globalSearchMinChars: 'Барои ҷустуҷӯ дар ҳамаи чатҳо аз 2 аломат ворид кунед',
    mentionTitle: 'Зикри иштирокчӣ',
    mentionAllEmpty: 'Иштирокчии мувофиқ нест',
    photoEditorTitle: 'Таҳриргари акс',
    photoRotateAction: 'Гардонидан',
    photoCropOriginal: 'Аслӣ',
    photoCropSquare: '1:1',
    photoCrop43: '4:3',
    photoCrop169: '16:9',
    photoDrawMode: 'Қалам',
    photoTextMode: 'Матн',
    photoTextPlaceholder: 'Навиштаҷот дар акс...',
    photoUndoAction: 'Бекор кардан',
    photoQualityStandard: 'Стандартӣ',
    photoQualityCompact: 'Сарфакорона',
    photoEstimatedSize: 'Ҳаҷм:',
    photoSendAction: 'Фиристодани акс',
    offlineQueuedBadge: 'Интизори шабака',
    offlineQueueSending: 'Фиристода истодааст...',
    offlineQueueFailed: 'Фиристода нашуд',
    retrySendAction: 'Такрор кардан',
    viewOnceToggle: '1× Якбора',
    viewOncePhotoLabel: 'Акс (1×)',
    viewOnceVideoLabel: 'Видео (1×)',
    viewOnceTapToOpen: 'Барои дидан пахш кунед',
    viewOnceOpenedLabel: 'Дида шуд',
    viewOnceModalHint: 'Намоиши якбора — пас аз пӯшидан медиа нест мешавад.',
    folderLocked: 'Пӯшида',
    lockChatAction: 'Пӯшидани чат',
    unlockChatAction: 'Кушодани чат',
    lockedChatsHint: 'Чатҳои пӯшида аз рӯйхати умумӣ пинҳон ва бо PIN муҳофизат шудаанд.',
    lockedChatsEmpty: 'Чатҳои пӯшида нест.',
    lockedSetupPinHint: 'Аввал дар Профил PIN-рамзи 4-рақамаро танзим кунед.',
    starredMessagesTitle: 'Паёмҳои баргузида',
    starMessageAction: 'Ситорача гузоштан',
    unstarMessageAction: 'Ситорачаро гирифтан',
    starredEmpty: 'Шумо ҳанӯз ягон паёмро баргузида накардаед.',
    jumpToMessageAction: 'Гузаштан',
    privacyReadReceiptsLabel: 'Нишонаҳои хондан (галочкаҳои кабуд)',
    privacyReadReceiptsHint: 'Агар хомӯш кунед, шумо низ дар чатҳои шахсӣ нишонаи хонданро намебинед.',
    privacyShowAvatarLabel: 'Кӣ акси профили маро мебинад',
    privacyShowBioLabel: 'Кӣ бахши «Дар бораи ман»-ро мебинад',
    broadcastsTitle: 'Рӯйхатҳои пахш',
    broadcastNewButton: 'Рӯйхати нав',
    broadcastListNamePlaceholder: 'Номи рӯйхат (мас. Мизоҷон)',
    broadcastRecipientsLabel: 'Қабулкунандагон',
    broadcastSendPlaceholder: 'Матни паём ба ҳамаи рӯйхат...',
    broadcastSendButton: 'Фиристодан',
    broadcastSentNotice: 'Пахш фиристода шуд',
    broadcastEmpty: 'Барои фиристодани паёми инфиродӣ ба чанд нафар рӯйхат созед.',
    contactCardAction: 'Тамос',
    contactCardMessageLabel: 'Тамос',
    selectContactTitle: 'Фиристодани тамос',
    writeMessageAction: 'Паём навиштан',
    liveLocationModeNow: 'Танҳо ҳозир',
    liveLocationMode15m: 'Зинда 15 дақ',
    liveLocationMode1h: 'Зинда 1 соат',
    liveLocationBadge: 'LIVE',
    liveLocationStopAction: 'Қатъ кардан',
    liveLocationStoppedBadge: 'Қатъ шуд',
    liveLocationSharingBanner: 'Пахши зиндаи макони шумо фаъол аст',
    storyVideoTab: 'Видео',
    storyVideoHint: 'Видеои кӯтоҳ интихоб кунед (то 50 МБ)',
    discoverTitle: 'Ҷомеаҳо ва каналҳо',
    channelsCatalogTab: 'Каталоги каналҳо',
    communitiesTab: 'Ҷомеаҳо',
    publicChannelToggle: 'Канали оммавӣ (дар каталог намоён)',
    channelDescriptionLabel: 'Тавсифи канал',
    channelDescriptionPlaceholder: 'Канал дар бораи чӣ аст...',
    subscribeChannelAction: 'Обуна шудан',
    subscribedBadge: 'Обуна',
    communityCreateButton: 'Сохтани ҷомеа',
    communityNamePlaceholder: 'Номи ҷомеа',
    communityJoinAction: 'Ҳамроҳ шудан',
    communityAddGroupAction: 'Иловаи гурӯҳ',
    communityMembersCount: 'иштирокчиён',
    communityGroupsCount: 'гурӯҳ',
    discoverEmpty: 'Ҳанӯз чизе ёфт нашуд.',
    qrLoginTab: 'Бо QR-рамз',
    qrLoginTitle: 'Воридшавӣ бо QR-рамз',
    qrLoginHint: 'Дар телефон Taj Chat-ро кушоед → Профил → Пайваст кардани дастгоҳ ва скан кунед.',
    qrLoginRefreshing: 'Навсозии QR...',
    qrFindTab: 'Тамос бо QR',
    qrFindTitle: 'Ёфтани тамос бо QR-код',
    qrFindHint: 'QR-коди дӯстатонро бо камера скан кунед, расми QR-ро интихоб кунед ё пайвандро гузоред.',
    qrStartCameraButton: 'Скан бо камера',
    qrStopCameraButton: 'Қатъи камера',
    qrUploadPhotoButton: 'Боркунии расми QR',
    qrPastePlaceholder: 'Пайванд ё @username-ро гузоред...',
    qrFindButton: 'Ёфтан',
    qrNotRecognizedError: 'QR-код дар расм шинохта нашуд. Расми равшантарро санҷед.',
    qrCameraDeniedError: 'Дастрасӣ ба камера нест. Камераро иҷозат диҳед ё расми QR бор кунед.',
    qrWrongDeviceLinkHint: 'Ин QR-код барои пайвасти дастгоҳ аст. Барои воридшавӣ «Бо QR-рамз»-ро интихоб кунед.',
    qrContactNotFoundError: 'Тамос бо ин QR-код ёфт нашуд.',
    qrLoginToChatHint: 'Барои иловаи тамос ва навиштан ворид шавед ё сабти ном кунед.',
    qrLoginAndOpenButton: 'Ворид шудан ва кушодан',
    qrRegisterAndOpenButton: 'Сабти ном ва суҳбат',
    qrPendingBanner: 'Пас аз воридшавӣ тамос кушода мешавад:',
    linkDeviceButton: 'Пайваст кардани дастгоҳ бо QR',
    linkDeviceHint: 'QR-рамзро дар экрани воридшавӣ скан кунед ё сатрро гузоред.',
    linkDeviceInputPlaceholder: 'tajchat-link:...',
    linkDeviceConfirmButton: 'Тасдиқи воридшавӣ',
    linkDeviceSuccessNotice: 'Дастгоҳ бомуваффақият пайваст шуд!',
    linkDeviceScanCamera: 'Скан бо камера',
    linkDeviceErrorNotice: 'Пайваст нашуд. Рамзро санҷед.',
    businessTitle: 'Абзорҳои бизнес',
    businessHint: 'Профили бизнес, каталоги молҳо, ҷавобҳои зуд / ва автоҷавоб.',
    businessEnableToggle: 'Фаъол кардани Бизнес-аккаунт',
    businessCategoryLabel: 'Самти фаъолият',
    businessAddressLabel: 'Суроға',
    businessHoursLabel: 'Соатҳои корӣ',
    businessGreetingLabel: 'Паёми саломгӯӣ',
    businessAwayToggle: 'Автоҷавоб «Дар ҷо нест»',
    businessAwayLabel: 'Матни автоҷавоб (ҳар 30 дақ)',
    businessQuickRepliesTitle: 'Ҷавобҳои зуд (бо /)',
    businessShortcutPlaceholder: 'Фармон (мас. price)',
    businessReplyTextPlaceholder: 'Матни ҷавоби зуд...',
    businessAddQuickReply: 'Иловаи қолаб',
    businessCatalogTitle: 'Каталоги мол ва хизматрасонӣ',
    businessItemTitlePlaceholder: 'Номи мол/хизмат',
    businessItemPricePlaceholder: 'Нарх (мас. 150 сомонӣ)',
    businessItemDescPlaceholder: 'Тавсифи кӯтоҳ...',
    businessAddCatalogItem: 'Илова ба каталог',
    businessSavedNotice: 'Профили бизнес сабт шуд',
    businessViewProfileAction: 'Бизнес ва каталог',
    businessAutoReplyBadge: 'Автоҷавоб',
    businessCatalogOrderAction: 'Пурсидан дар бораи мол',
    businessBadge: 'Бизнес',
    linkedDevicesTitle: 'Дастгоҳҳои пайвастшуда',
    linkedDevicesSubtitle: 'Компютер, планшет ё браузери дигарро бо QR-рамз ё пайванд пайваст кунед.',
    linkedDevicesEmpty: 'Ҳоло дастгоҳҳои дигари пайвастшуда нестанд.',
    unlinkDeviceAction: 'Ҷудо кардан',
    linkDeviceApproveTitle: 'Дастгоҳи навро пайваст кунем?',
    linkDeviceApproveConfirm: 'Пайваст кардан',
    copyCodeButton: 'Нусхаи рамз',
    codeCopiedNotice: 'Рамз нусха шуд',
    crossAppShareTitle: 'Пайванд барои муошират байни барномаҳо',
    crossAppShareHint: 'Ин пайвандро ба Telegram, WhatsApp ё дигар барнома фиристед — мусоҳиб фавран дар Taj Chat бо шумо менависад.',
    personalLinkLabel: 'Пайванди шахсии шумо барои тамос',
    appLinkLabel: 'Пайванди умумии Taj Chat',
    notifAndSoundsTitle: 'Огоҳиҳо ва овозҳо',
    notifInAppBannerLabel: 'Огоҳии фаврӣ дар дохили барнома',
    notifSendSoundsLabel: 'Овози фиристодан ва реаксияҳо',
    notifVibrationLabel: 'Ларзиш ҳангоми огоҳӣ',
    notifSoundToneLabel: 'Оҳанги огоҳӣ',
    notifNewMessageFallback: 'Паёми нав',
    testNotificationButton: 'Санҷидани овоз ва огоҳӣ',
    testNotificationSentNotice: 'Огоҳии санҷишӣ фиристода шуд!',
    secondaryPhoneLabel: 'Телефони дуюм (ихтиёрӣ)',
    secondaryPhonePlaceholder: '+992 918 00 00 00',
    saveSecondaryPhoneButton: 'Сабти рақами дуюм',
    secondaryPhoneSavedNotice: 'Рақами дуюм нав шуд',
    addContactFindTab: 'Ҷустуҷӯ дар Taj Chat',
    addContactByPhonesTab: 'Бо 1–2 телефон',
    contactNameLabel: 'Номи тамос',
    contactNamePlaceholder: 'Масалан: Алишер',
    phone1Label: 'Телефони 1',
    phone2Label: 'Телефони 2 (ихтиёрӣ)',
    savePhoneContactButton: 'Сабти тамос',
    phoneBookContactsTitle: 'Тамосҳо бо рақамҳо',
    inTajChatBadge: 'Дар Taj Chat',
    notInTajChatBadge: 'Ҳанӯз дар Taj Chat нест',
    deleteContactAction: 'Нест кардан',
    addWithTwoPhonesButton: 'Сабти тамос бо телефонҳо',
    weatherOnlineLabel: 'Обу ҳаво онлайн',
    weatherLoading: 'Боркунии обу ҳаво...',
    weatherError: 'Обу ҳаво нав нашуд',
    weatherRetry: 'Такрор',
    weatherFeelsLike: 'Эҳсос мешавад',
    weatherHumidity: 'Намнокӣ',
    weatherWind: 'Шамол',
    weatherWindUnit: 'км/с',
    weatherForecastTitle: 'Пешгӯии обу ҳаво онлайн',
    weatherTodayLabel: 'Имрӯз',
    weatherTomorrowLabel: 'Пагоҳ',
    weatherMyLocationBtn: 'Макони ман',
    weatherSearchPlaceholder: 'Ҷустуҷӯи шаҳр (мас. Душанбе, Хуҷанд)...',
    weatherQuickCitiesLabel: 'Интихоби зуди шаҳр',
    weatherGeoDenied: 'Дастрасӣ ба макон нест. Шаҳрро дастӣ интихоб кунед.',
    weatherSearchEmpty: 'Шаҳр ёфт нашуд.',
    weatherUpdatedNow: 'Онлайн',
    birthdayLabel: 'Санаи таваллуд',
    birthdaysTitle: 'Рӯзҳои таваллуд',
    birthdaysSubtitle: 'Дӯстон ва наздиконро бо як пахш табрик кунед.',
    birthdaysTodaySection: 'Имрӯз зодрӯз доранд',
    birthdaysUpcomingSection: '30 рӯзи наздик',
    birthdaysAllSavedSection: 'Ҳамаи санаҳои сабтшуда',
    birthdaysEmptyToday: 'Имрӯз ягон тамос зодрӯз надорад.',
    birthdaysEmptyUpcoming: 'Дар 30 рӯзи наздик зодрӯзе нест.',
    birthdaysMyBirthdayTitle: 'Зодрӯзи ман',
    birthdaysMyBirthdayHint: 'Санаро ворид кунед, то дӯстон зодрӯзатонро бинанд ва табрик гӯянд.',
    birthdaysHappyOwnBanner: 'Зодрӯз муборак! Ҳар рӯзатон пур аз шодӣ ва гармӣ бошад!',
    birthdaysTodayBannerPrefix: 'Имрӯз зодрӯз дорад:',
    birthdaysCongratulateAction: 'Табрик кардан',
    birthdaysComposeTitle: 'Табрикоти зодрӯз',
    birthdaysTemplateLabel: 'Табрикоти омода',
    birthdaysTemplate1: 'Зодрӯз муборак, {name}! Бароятон сиҳатмандӣ, хушбахтӣ, барор ва амалӣ шудани ҳама орзуҳоро таманно дорам!',
    birthdaysTemplate2: '{name}, бо зодрӯзатон табрик мегӯям! Дар хонадонатон ҳамеша файзу баракат ва шодмонӣ бошад!',
    birthdaysTemplate3: 'Ид муборак, {name}! Барору комёбӣ, муҳаббати наздикон ва рӯҳияи болида ҳамеша ҳамроҳатон бошад!',
    birthdaysCustomPlaceholder: 'Табрики худро нависед...',
    birthdaysIncludeStickerLabel: 'Иловаи стикери идона',
    birthdaysSendGreetingButton: 'Фиристодани табрик',
    birthdaysGreetingSentNotice: 'Табрик фиристода шуд!',
    birthdaysAddLocalTitle: 'Сабти зодрӯзи тамос',
    birthdaysSelectContactPlaceholder: 'Тамосро интихоб кунед...',
    birthdaysSaveLocalButton: 'Сабти сана',
    birthdaysRemoveLocalAction: 'Тоза кардан',
    birthdaysTurnsAge: '{age}-сола мешавад',
    birthdaysInDays: 'Пас аз {days} рӯз',
    birthdaysTodayBadge: 'Имрӯз',
    birthdaysTomorrowBadge: 'Пагоҳ',
    birthdaysSavedNotice: 'Санаи таваллуд сабт шуд',
    weatherPickCityLabel: 'Шаҳр',
    birthdaysAppCongratsTitle: 'Зодрӯз муборак, {name}!',
    birthdaysAppCongratsBody: 'Taj Chat шуморо аз самими қалб бо зодрӯзатон табрик мегӯяд! Бароятон сиҳатмандӣ, хушбахтӣ, барор ва рӯҳияи болида таманно дорем!',
    birthdaysAppCongratsThanks: 'Ташаккур!',
    birthdaysTodayFriendShort: 'Имрӯз зодрӯз дорад!',
    soundTones: {
      taj: 'Помир',
      pulse: 'Пулс',
      chime: 'Зангӯла',
      soft: 'Мулоим',
      melody: 'Оҳанг',
    },
    emojiCategories: {
      recent: 'Охирин',
      digits: 'Рақамҳо ва аломатҳо',
      smileys: 'Смайлҳо ва одамон',
      gestures: 'Ишораҳо',
      hearts: 'Дилҳо',
      animals: 'Ҳайвонҳо',
      food: 'Хӯрок',
      travel: 'Сафар',
      objects: 'Ашёҳо',
    },
    errors: {
      INVALID_USERNAME: 'Номи корбар бояд 3–24 аломат бошад: ҳарфҳои лотинӣ, рақамҳо ё _.',
      INVALID_DISPLAY_NAME: 'Номи худро ворид кунед (1–60 аломат).',
      INVALID_BIRTHDAY: 'Санаи дурусти таваллудро ворид кунед.',
      OFFER_REQUIRED: 'Лутфан розигии худро ба офертаи оммавӣ ва сиёсати махфият тасдиқ кунед.',
      INVALID_PHONE: 'Рақами дурусти телефонро ворид кунед (аз 9 то 15 рақам, масалан +992 900 00 00 00).',
      PHONE_TAKEN: 'Ин рақам аллакай сабт шудааст.',
      INVALID_PASSWORD: 'Рамз бояд на камтар аз 6 аломат бошад.',
      INVALID_CURRENT_PASSWORD: 'Рамзи ҷорӣ нодуруст аст.',
      PASSWORDS_MISMATCH: 'Рамзҳо мувофиқат намекунанд.',
      INVALID_CODE: 'Рамзи SMS нодуруст аст.',
      CODE_EXPIRED: 'Мӯҳлати рамз гузашт (5 дақиқа). Рамзи нав дархост кунед.',
      CODE_INVALIDATED: 'Шумораи кӯшишҳо (5) гузашт. Рамзи нав дархост кунед.',
      CODE_NOT_FOUND: 'Аввал рамзи SMS дархост кунед.',
      COOLDOWN_ACTIVE: 'Пеш аз дархости дубора каме интизор шавед.',
      RATE_LIMIT_EXCEEDED: 'Дархостҳо хеле зиёданд. Каме интизор шуда дубора кӯшиш кунед.',
      RATE_LIMITED_LOGIN: 'Кӯшишҳои номуваффақи воридшавӣ хеле зиёданд. Каме интизор шавед.',
      RESET_SESSION_EXPIRED: 'Вақти ивази рамз гузашт. Аз нав оғоз кунед.',
      USERNAME_TAKEN: 'Ин номи корбар аллакай банд аст.',
      INVALID_CREDENTIALS: 'Номи корбар, рақами телефон ё рамз нодуруст аст.',
      MISSING_CREDENTIALS: 'Номи корбар ё рақами телефон ва рамзро ворид кунед.',
      SMS_DELIVERY_FAILED: 'Фиристодани рамз имконнопазир шуд. Танзимоти SMS-шлюзро санҷед ё дертар кӯшиш кунед.',
      NETWORK_ERROR: 'Хатогии пайвастшавӣ ба сервер.',
      GENERIC: 'Хатогӣ рух дод. Боз кӯшиш кунед.',
    },
  },
  en: {
    appName: 'Taj Chat',
    tagline: 'Multilingual messenger for fast communication.',
    loginTab: 'Sign in',
    registerTab: 'Sign up',
    usernameLabel: 'Username (@username)',
    usernamePlaceholder: 'e.g., alisher_tj',
    loginIdentifierLabel: 'Username or phone number',
    loginIdentifierPlaceholder: '@alisher_tj or +992 900 00 00 00',
    phoneLabel: 'Phone number',
    phonePlaceholder: '+992 900 00 00 00',
    phoneHint: 'Your number stays hidden and is used for sign-in, recovery, and exact search.',
    displayNameLabel: 'Display name',
    displayNamePlaceholder: 'Alisher Nazarov',
    bioLabel: 'Bio',
    bioPlaceholder: 'City, interests, or status',
    passwordLabel: 'Password',
    passwordPlaceholder: 'At least 6 characters',
    loginButton: 'Sign in',
    registerButton: 'Create account',
    forgotPasswordLink: 'Forgot password?',
    resetTitle: 'Reset password',
    resetStep1Hint: 'Enter the phone number linked to your account. We will send a 6-digit SMS code.',
    sendCodeButton: 'Send code',
    codeSentNotice: 'If this number is registered, a verification code was sent (valid for 5 minutes).',
    smsCodeLabel: 'SMS code (6 digits)',
    smsCodePlaceholder: '000000',
    verifyCodeButton: 'Verify code',
    resendCodeButton: 'Resend code',
    resendInSeconds: 'Resend in',
    devSmsPreviewTitle: 'Test SMS code (dev mode)',
    newPasswordLabel: 'New password',
    confirmPasswordLabel: 'Confirm new password',
    saveNewPasswordButton: 'Save new password',
    passwordChangedSuccess: 'Password updated',
    backToLogin: 'Back to sign in',
    attemptsLeftLabel: 'Attempts left:',
    secondsShort: 's',
    authTip: 'To test live messaging, open a second tab and sign in with another account.',
    chatsTab: 'Chats',
    contactsTab: 'Contacts',
    profileTab: 'Profile',
    searchChatsPlaceholder: 'Search chats or phone...',
    searchContactsPlaceholder: 'Name, @username, or phone...',
    newChatButton: 'New chat',
    savedMessagesTitle: 'Saved Messages',
    savedMessagesSubtitle: 'Personal notes and media',
    noChatsTitle: 'No chats yet',
    noChatsSubtitle: 'Find someone in Contacts or start a new conversation.',
    noContactsTitle: 'No contacts found',
    noContactsSubtitle: 'Try a different search query.',
    selectChatTitle: 'Select a chat',
    selectChatSubtitle: 'Send messages, photos, and voice notes in real time.',
    online: 'online',
    offline: 'offline',
    lastSeenRecently: 'last seen recently',
    typing: 'typing...',
    typingOne: '{a} is typing...',
    typingTwo: '{a} and {b} are typing...',
    typingMany: '{a}, {b} and {count} more are typing...',
    membersCount: 'members',
    messagePlaceholder: 'Write a message...',
    sendPhoto: 'Send photo',
    recordVoice: 'Record voice message',
    stopRecording: 'Send voice',
    cancelRecording: 'Cancel recording',
    recordingVoice: 'Recording',
    voiceMessage: 'Voice message',
    photoMessage: 'Photo',
    noMessagesYet: 'No messages yet',
    startConversationHint: 'Write the first message, share a photo, or record a voice note.',
    deleteMessage: 'Delete',
    newChatModalTitle: 'New chat',
    directChatMode: 'Direct',
    groupChatMode: 'Group',
    groupNameLabel: 'Group name',
    groupNamePlaceholder: 'e.g., Friends in Dushanbe',
    selectParticipants: 'Select participants',
    createGroupButton: 'Create group',
    cancelButton: 'Cancel',
    profileTitle: 'Profile',
    editProfile: 'Edit profile',
    saveChanges: 'Save changes',
    profileSaved: 'Profile updated',
    changePhoto: 'Change photo',
    languageLabel: 'Interface language',
    russianName: 'Русский',
    tajikName: 'Тоҷикӣ',
    englishName: 'English',
    chineseName: '中文（简体）',
    logoutButton: 'Log out',
    accountInfo: 'Account info',
    allowFindByPhoneLabel: 'Allow finding me by phone',
    allowFindByPhoneHint: 'Others can find your profile using your exact phone number. Your number remains hidden.',
    bindPhoneButton: 'Verify phone via SMS',
    phoneVerifiedBadge: 'Verified',
    phoneBindSuccess: 'Phone number verified and linked',
    missingPhoneBanner: 'Add and verify your phone number in Profile to enable password recovery.',
    addPhoneAction: 'Add',
    dbReadyNote: 'Connected to the real-time server (WebSocket + REST API) with a database adapter ready for PostgreSQL or Firebase.',
    micPermissionError: 'Microphone access denied. Please allow access in your browser settings.',
    uploadError: 'Failed to upload file. Check file format and size (up to 10 MB).',
    photoCaptionPlaceholder: 'Add a caption (optional)...',
    sendAsFileAction: 'Send as file',
    originalQualityBadge: 'Original quality',
    openOriginalAction: 'Open original',
    downloadOriginalAction: 'Download original',
    fileTooLargeError: 'File is too large. Maximum size is 50 MB.',
    unsupportedFileTypeError: 'Unsupported file type. Choose a photo, video, or document (PDF, DOCX, XLSX, TXT, ZIP).',
    fileEmptyError: 'The selected file is empty.',
    fileMessageLabel: 'File',
    fileCaptionPlaceholder: 'File caption (optional)...',
    attachMenuLabel: 'Attach',
    geolocationAction: 'Location',
    geolocationModalTitle: 'Send location?',
    geolocationLoading: 'Detecting your location…',
    geolocationAddressLoading: 'Resolving place name…',
    geolocationAddressUnknown: 'Place name unavailable — coordinates will be sent',
    geolocationCoordinatesLabel: 'Coordinates',
    geolocationAccuracyLabel: 'Accuracy',
    geolocationConfirmSend: 'Send location',
    geolocationPermissionDenied: 'Location access was denied. Enable location access in your browser settings and try again.',
    geolocationUnavailable: 'Geolocation is unavailable on this device or browser.',
    geolocationTimeout: 'Location request timed out. Please try again.',
    locationMessageLabel: 'Location',
    openOnMapAction: 'Open on map',
    geolocationCaptionPlaceholder: 'Location note (optional)...',
    sendButton: 'Send',
    closeButton: 'Close',
    backButton: 'Back',
    today: 'Today',
    yesterday: 'Yesterday',
    startChatAction: 'Message',
    addToContactsAction: 'Add to contacts',
    inContactsBadge: 'In contacts',
    savedContactsSectionTitle: 'My contacts',
    otherUsersSectionTitle: 'All users',
    addContactButton: 'Add contact',
    addContactModalSubtitle: 'Search by name, @username, or phone number and tap Add to contacts.',
    refreshContactsAction: 'Refresh',
    noSavedContactsHint: 'Add friends using Add contact or from the list below so they always stay pinned here.',
    showAllContactsAction: 'Show all',
    phoneNotFoundTitle: 'No user found with this phone number. They may not be registered yet.',
    phoneSearchSectionTitle: 'Phone lookup in Taj Chat',
    phoneSearchRegistered: 'Registered in Taj Chat',
    phoneSearchYourNumber: 'This is your number — registered in Taj Chat',
    phoneSearchNotRegistered: 'Not registered in Taj Chat',
    phoneSearchEnterMore: 'Enter full phone number (at least 9 digits)',
    phoneSearchOpenChat: 'Message',
    inviteToTajChatButton: 'Invite to Taj Chat',
    inviteShareText: 'Hey! Join me on Taj Chat — a fast messenger for chats and calls:',
    inviteCopiedNotice: 'Invite message and link copied',
    shareInviteTitle: 'Share invitation',
    copyInviteButton: 'Copy invitation',
    chatSettingsTitle: 'Chat settings',
    hideChatAction: 'Hide chat',
    hideChatConfirmMessage: 'Hide this chat? You can restore it later in settings',
    hiddenChatsTitle: 'Hidden chats',
    hiddenChatsSubtitle: 'Hidden chats are removed from the main list while all messages and call history stay saved.',
    noHiddenChats: 'No hidden chats',
    unhideChatAction: 'Show again',
    translateBarTitle: 'Message translation',
    autoTranslateToggle: 'Auto-translate messages',
    translationTargetLabel: 'Translate to',
    translationPrefix: 'Translation:',
    translatingStatus: 'Translating…',
    translationFailed: 'Translation failed',
    translationNotConfigured: 'Start the server and configure a translation API key.',
    translationTemporarilyUnavailable: 'Translation temporarily unavailable',
    translateAction: 'Translate',
    speakTranslationAction: 'Listen',
    stopSpeakingAction: 'Stop',
    speakingLoadingStatus: 'Generating voice…',
    ttsUnavailableNotice: 'Voice playback temporarily unavailable',
    blockedContactStatus: 'Contact blocked',
    blockContactAction: 'Block contact',
    unblockContactAction: 'Unblock',
    blockConfirmMessage: 'Block this contact? You will not be able to send them messages, and their incoming messages and notifications will be hidden.',
    unblockConfirmMessage: 'Unblock this contact? You will be able to send them messages and receive notifications again.',
    blockedComposerNotice: 'Contact blocked. Unblock this contact to send messages.',
    directoryContactLabel: 'Community',
    callVoiceButton: 'Voice call',
    callVideoButton: 'Video call',
    callingStatus: 'Calling...',
    incomingVoiceCall: 'Incoming voice call',
    incomingVideoCall: 'Incoming video call',
    acceptCall: 'Accept',
    declineCall: 'Decline',
    cancelCall: 'Cancel',
    endCall: 'End call',
    muteMic: 'Mute',
    unmuteMic: 'Unmute',
    disableCamera: 'Turn off camera',
    enableCamera: 'Turn on camera',
    switchCamera: 'Switch camera',
    speakerphone: 'Speaker',
    videoEffectsButton: 'Effects',
    videoEffectsTitle: 'Video effects',
    effectNone: 'No effect',
    effectBlur: 'Background blur',
    effectGrayscale: 'Black & White',
    effectSepia: 'Sepia',
    effectMirror: 'Mirror',
    disableEffectButton: 'Turn off effect',
    callNoAnswer: 'No answer',
    callUserOffline: 'User is offline',
    callUserBusy: 'Busy',
    callRejected: 'Call declined',
    callEnded: 'Call ended',
    callConnecting: 'Connecting...',
    callPermissionTitle: 'Microphone & camera access required',
    callPermissionBodyMic: 'Allow microphone access to make voice calls.',
    callPermissionBodyCamMic: 'Allow camera and microphone access to make video calls.',
    callPermissionHttpsHint: 'Browser calls require a secure HTTPS connection.',
    callPermissionSteps:
      'How to enable: tap the lock (or site settings) icon in your browser address bar → Permissions → enable Microphone and Camera, then reload the page. On mobile, also check Settings → Apps → Browser → Permissions.',
    tryAgainButton: 'Try again',
    callHistoryVoice: 'Voice call',
    callHistoryVideo: 'Video call',
    callHistoryMissed: 'Missed call',
    minShort: 'min',
    secShort: 's',
    emojiButtonLabel: 'Emoji',
    emojiSearchPlaceholder: 'Search emoji...',
    emojiNoResults: 'No emoji found',
    emojiRecentEmpty: 'Recently used emojis will appear here',
    addReactionLabel: 'Add reaction',
    moreReactionsLabel: 'More emojis',
    callsTab: 'Calls',
    noCallsTitle: 'No calls yet',
    noCallsSubtitle: 'Your voice and video call history will appear here.',
    callOutgoing: 'Outgoing',
    callIncoming: 'Incoming',
    themeLabel: 'Appearance',
    themeDark: 'Dark',
    themeLight: 'Light',
    msgStatusSent: 'Sent',
    msgStatusDelivered: 'Delivered',
    msgStatusRead: 'Read',
    notifPromptTitle: 'Taj Chat Notifications',
    notifPromptBody: 'Enable notifications so you never miss messages and calls',
    notifEnableButton: 'Enable',
    notifLaterButton: 'Later',
    notificationsTitle: 'Notifications',
    notifMessagesLabel: 'Messages',
    notifCallsLabel: 'Calls',
    notifSoundLabel: 'Sound',
    notifShowTextLabel: 'Show message text',
    notifShowTextHint: 'When turned off, notifications show only “New message”.',
    notifActiveBadge: 'Push active',
    notifEnableNow: 'Enable push notifications',
    notifDeniedHint:
      'Notifications are blocked in your browser. To enable: click the lock (or site settings) icon in the address bar → Permissions → Notifications → Allow, then reload the page.',
    notifUnsupportedNote:
      'Push notifications are unavailable here (requires HTTPS and Service Worker support).',
    installSectionTitle: 'Download App',
    installSectionHint: 'Install Taj Chat on your phone or computer for instant launch and reliable notifications.',
    installAppButton: 'Download app',
    installInstalledBadge: 'Installed',
    installIosHint: 'Tap Share, then Add to Home Screen',
    installIosSteps:
      'On iPhone and iPad, push notifications work after adding the app to your Home Screen: open the Safari Share menu at the bottom and choose “Add to Home Screen”.',
    installModalTitle: 'Download Taj Chat',
    installModalAndroidSteps:
      'Open the browser menu (⋮ at top-right) and tap “Install app” or “Add to Home screen”.',
    installModalDesktopSteps:
      'Click the install icon on the right side of the address bar or open browser menu (⋮) → “Install Taj Chat”.',
    installModalOpenInBrowserNote:
      'If opened inside Telegram or another in-app browser, open the page in Safari or Chrome first.',
    replyAction: 'Reply',
    replyingToLabel: 'Replying to',
    replyPhotoLabel: 'Photo',
    replyVoiceLabel: 'Voice message',
    replyFileLabel: 'File',
    replyLocationLabel: 'Location',
    editMessageAction: 'Edit',
    editingMessageLabel: 'Editing message',
    editedBadge: 'edited',
    saveEditButton: 'Save',
    forwardAction: 'Forward',
    forwardModalTitle: 'Forward message',
    forwardSelectChatsHint: 'Select chats to forward to',
    forwardedFromLabel: 'Forwarded from',
    forwardConfirmButton: 'Forward',
    forwardedNotice: 'Message forwarded',
    searchInChatPlaceholder: 'Search in chat...',
    searchInChatLabel: 'Search messages',
    searchNoMatches: 'No matches',
    pinMessageAction: 'Pin in chat',
    unpinMessageAction: 'Unpin',
    pinnedMessageLabel: 'Pinned message',
    pinChatAction: 'Pin chat',
    unpinChatAction: 'Unpin chat',
    chatActionPinContact: 'Pin contact',
    chatActionUnpinContact: 'Unpin contact',
    chatActionHide: 'Hide contact',
    chatActionForward: 'Forward',
    chatActionReply: 'Reply',
    chatActionDelete: 'Delete',
    chatActionCopied: 'Copied to forward',
    documentMessageLabel: 'Document',
    transcribeVoiceAction: 'Transcribe',
    transcribingVoiceStatus: 'Transcribing…',
    voiceTranscriptLabel: 'Transcript:',
    voiceTranscriptEmpty: 'No speech detected',
    transcribeUnavailableNotice: 'Voice transcription unavailable',
    groupManageTitle: 'Group management',
    groupTitleLabel: 'Group name',
    saveGroupTitleButton: 'Save name',
    addMembersAction: 'Add members',
    addMembersModalTitle: 'Add to group',
    removeMemberAction: 'Remove',
    leaveGroupAction: 'Leave group',
    leaveGroupConfirm: 'Are you sure you want to leave this group?',
    groupCreatorBadge: 'Creator',
    groupInvitePrivacyError: 'This user disabled group invites in their privacy settings.',
    noAvailableMembers: 'No available contacts to add',
    privacySettingsTitle: 'Privacy',
    privacyShowLastSeenLabel: 'Who can see my online & last seen',
    privacyAllowCallsLabel: 'Who can call me',
    privacyAllowGroupInvitesLabel: 'Who can add me to groups',
    privacyEveryone: 'Everyone',
    privacyContacts: 'My contacts',
    privacyNobody: 'Nobody',
    appearanceSettingsTitle: 'Chat personalization',
    wallpaperLabel: 'Chat wallpaper',
    wallpaperDefault: 'Classic',
    wallpaperAurora: 'Aurora',
    wallpaperMidnight: 'Midnight',
    wallpaperEmerald: 'Emerald',
    wallpaperWarm: 'Warm sunset',
    fontSizeLabel: 'Message font size',
    fontSizeSmall: 'Small',
    fontSizeMedium: 'Medium',
    fontSizeLarge: 'Large',
    showWatermarkLabel: 'Contact photo watermark in chat',
    showWatermarkHint: 'Show a subtle translucent contact avatar in the center of the chat.',
    folderAll: 'All',
    folderDirect: 'Direct',
    folderGroups: 'Groups',
    folderUnread: 'Unread',
    muteChatAction: 'Mute notifications',
    unmuteChatAction: 'Unmute notifications',
    chatMutedBadge: 'Muted',
    pollAction: 'Poll',
    createPollTitle: 'Create poll',
    pollQuestionLabel: 'Question',
    pollQuestionPlaceholder: 'e.g., What time should we meet?',
    pollOptionsLabel: 'Options',
    pollOptionPlaceholder: 'Option',
    pollAddOption: 'Add option',
    pollMultiChoiceLabel: 'Allow multiple choices',
    pollCreateButton: 'Publish poll',
    pollVotesCount: 'votes',
    pollMessageLabel: 'Poll',
    disappearingTitle: 'Disappearing messages',
    disappearingOff: 'Off',
    disappearing24h: '24 hours',
    disappearing7d: '7 days',
    disappearingNotice: 'Auto-delete timer:',
    shareScreenAction: 'Screen',
    stopScreenShareAction: 'Stop share',
    screenSharingBadge: 'Screen sharing',
    groupCallVoiceButton: 'Group call',
    groupCallVideoButton: 'Group video',
    groupCallTitle: 'Group call',
    groupCallJoinButton: 'Join',
    groupCallLeaveButton: 'Leave',
    groupCallActiveBanner: 'Group call in progress',
    groupCallParticipantsCount: 'joined',
    incomingGroupCall: 'Invited you to a group call',
    storiesTitle: 'Stories',
    myStoryLabel: 'My story',
    addStoryButton: 'Add',
    storyTextTab: 'Text',
    storyPhotoTab: 'Photo',
    storyTextPlaceholder: 'Share an update or mood for 24 hours...',
    storyPublishButton: 'Post for 24h',
    storyEmptyHint: 'Share what you are up to with your friends',
    storyViewedBy: 'Views:',
    deleteStoryAction: 'Delete story',
    storyJustNow: 'just now',
    pinLockTitle: 'App PIN Lock',
    pinLockHint: 'Protect your messages on this device with a 4-digit PIN.',
    pinEnableButton: 'Set PIN',
    pinChangeButton: 'Change PIN',
    pinDisableButton: 'Disable PIN',
    pinEnterTitle: 'Enter PIN',
    pinSetNewTitle: 'Choose a 4-digit PIN',
    pinConfirmTitle: 'Confirm PIN',
    pinWrongCode: 'Incorrect PIN',
    pinMismatch: 'PINs do not match, try again',
    pinEnabledBadge: 'Lock enabled',
    lockAppNowButton: 'Lock now',
    pinDisabledNotice: 'PIN lock disabled',
    appIconTitle: 'Taj Chat Icon Theme',
    appIconSubtitle: 'Pick an app icon style (#1–#7 or classic).',
    appIconDefault: 'Classic',
    appIconVariant1: '#1 Indigo & Mint',
    appIconVariant2: '#2 Teal & Cobalt',
    appIconVariant3: '#3 Emerald & Lime',
    appIconVariant4: '#4 Coral & Blue',
    appIconVariant5: '#5 Tangerine & Violet',
    appIconVariant6: '#6 Graphite & Emerald',
    appIconVariant7: '#7 Amber & Fuchsia',
    cloudSyncTitle: 'Cloud Sync (Google)',
    cloudSyncHint: 'Back up your language, chat theme, app icon, and preferences to your cloud account.',
    cloudSyncConnectButton: 'Sign in with Google',
    cloudSyncNowButton: 'Save to cloud',
    cloudSyncRestoreButton: 'Restore from cloud',
    cloudSyncDisconnectButton: 'Disconnect',
    cloudSyncSavedNotice: 'Settings backed up to cloud',
    cloudSyncRestoredNotice: 'Settings restored from cloud',
    cloudSyncEmptyNotice: 'No saved cloud settings found yet',
    cloudSyncErrorNotice: 'Cloud sync failed',
    accountSecurityTitle: 'Account & Session Security',
    accountSecurityHint: 'Update your password or immediately sign out all other active devices.',
    changePasswordButton: 'Change password',
    currentPasswordLabel: 'Current password',
    accountNewPasswordLabel: 'New password',
    confirmNewPasswordLabel: 'Confirm new password',
    accountSavePasswordButton: 'Update password',
    passwordUpdatedNotice: 'Password updated and older sessions signed out',
    logoutOtherSessionsButton: 'Terminate all other sessions',
    logoutOtherSessionsNotice: 'All other devices and sessions were signed out',
    channelChatMode: 'Channel',
    createChannelButton: 'Create channel',
    channelNamePlaceholder: 'Channel title',
    channelBadge: 'Channel',
    channelReadOnlyNotice: 'Only channel admins can post messages here',
    channelSubscribersCount: 'subscribers',
    channelPostForbiddenError: 'Only channel admins can post messages.',
    adminBadge: 'Admin',
    promoteAdminAction: 'Make admin',
    demoteAdminAction: 'Remove admin',
    onlyAdminsEditToggle: 'Only admins can edit title',
    onlyAdminsInviteToggle: 'Only admins can add members',
    sharedMediaButton: 'Shared media & links',
    sharedMediaTitle: 'Shared Media & Links',
    mediaTabVisual: 'Photos',
    mediaTabVoice: 'Voice',
    mediaTabFiles: 'Files',
    mediaTabLinks: 'Links',
    mediaTabEmpty: 'Nothing shared in this tab yet',
    scheduleSendButton: 'Schedule message',
    scheduledModalTitle: 'Scheduled Messages',
    scheduleDateTimeLabel: 'Delivery date & time',
    scheduleConfirmButton: 'Schedule',
    scheduledEmpty: 'No scheduled messages yet',
    schedulePreset15m: 'In 15 min',
    schedulePreset1h: 'In 1 hour',
    schedulePresetTomorrow: 'Tomorrow 09:00',
    scheduledAddedNotice: 'Message scheduled',
    scheduledInvalidTimeNotice: 'Choose a time at least 1 minute in the future',
    emojiTabLabel: 'Emoji',
    stickerTabLabel: 'Stickers',
    gifTabLabel: 'GIF',
    stickerMessageLabel: 'Sticker',
    createStickerButton: 'Create sticker',
    createStickerTitle: 'Sticker Maker',
    myStickersSection: 'My stickers',
    stickerChoosePhoto: 'Choose photo',
    stickerChangePhoto: 'Change photo',
    stickerRemovePhoto: 'No photo',
    stickerShapeLabel: 'Shape',
    stickerShapeSquare: 'Square',
    stickerShapeCircle: 'Circle',
    stickerShapeHeart: 'Heart',
    stickerShapeStar: 'Star',
    stickerRemoveBgLabel: 'Remove background',
    stickerBgToleranceLabel: 'Tolerance',
    stickerOutlineLabel: 'Outline',
    stickerOutlineWhite: 'White',
    stickerOutlinePurple: 'Purple',
    stickerOutlineNone: 'None',
    stickerTextPlaceholder: 'Sticker text (optional)...',
    stickerLabelPlaceholder: 'Sticker name (e.g. Hello)',
    stickerZoomLabel: 'Zoom',
    stickerDragHint: 'Drag photo to position',
    stickerSaveAction: 'Save',
    stickerSaveAndSendAction: 'Send sticker',
    stickerLimitError: 'Sticker limit (50) reached. Delete some first.',
    deleteCustomStickerLabel: 'Delete sticker',
    stickerChooseVideo: 'Choose video',
    stickerRemoveVideo: 'Remove video',
    stickerVideoTrimLabel: 'Trim clip',
    stickerVideoStartLabel: 'Start',
    stickerVideoDurationLabel: 'Length',
    stickerVideoRendering: 'Cutting sticker...',
    stickerVideoUnsupportedError: 'Could not process video in this browser. Try another MP4 or WebM clip.',
    stickerVideoTooShortHint: 'Clip length 0.6s – 3.5s · loops smoothly',
    aiSummaryButton: 'AI Summary',
    aiSummaryTitle: 'AI Conversation Summary',
    aiSummaryRecentTab: 'Recent messages',
    aiSummaryUnreadTab: 'Unread only',
    aiSummaryLoading: 'Summarizing conversation…',
    aiSummaryUnavailable: 'AI summary is temporarily unavailable or API key is not configured.',
    aiSummaryEmpty: 'No text messages available to summarize.',
    aiSummaryMessagesCount: 'Messages analyzed:',
    exportChatTitle: 'Export chat history',
    exportChatTxtButton: 'Download .TXT',
    exportChatJsonButton: 'Download .JSON',
    biometricTitle: 'Biometric / Passkey',
    biometricHint: 'Unlock Taj Chat quickly with Face ID, Touch ID, or fingerprint.',
    biometricEnableButton: 'Enable biometrics',
    biometricDisableButton: 'Disable biometrics',
    biometricUnlockButton: 'Unlock with biometrics',
    biometricEnabledBadge: 'Biometrics enabled',
    biometricUnavailableNotice: 'Biometrics are not available in this browser or context.',
    biometricFailedNotice: 'Biometric verification failed. Please enter your PIN.',
    legalSectionTitle: 'Legal & Account Deletion',
    privacyPolicyLink: 'Privacy Policy',
    termsOfServiceLink: 'Terms of Service',
    offerLink: 'Public Offer',
    deleteAccountLink: 'Delete Account & Data',
    deleteAccountTitle: 'Delete account permanently',
    deleteAccountHint: 'Your profile, contacts, direct chats, notification tokens, and sessions will be permanently erased.',
    deleteAccountButton: 'Delete account',
    deleteAccountConfirmHint: 'Enter your current password to confirm. This action cannot be undone.',
    deleteAccountPasswordPlaceholder: 'Current password',
    deleteAccountSuccess: 'Your account and associated data have been permanently deleted.',
    backToAppButton: 'Back to Taj Chat',
    copyPublicUrlButton: 'Copy link',
    releaseUrlsLabel: 'Public URLs for Google Play Console',
    recordVideoNote: 'Record video note',
    videoNoteMessage: 'Video message',
    replyVideoNoteLabel: 'Video message',
    videoNoteRecordingHint: 'Recording video note · up to 60s',
    videoNoteFlipCamera: 'Flip camera',
    videoNoteCamPermissionError: 'Camera or microphone access denied. Allow permissions in your browser settings.',
    videoNoteUnsupportedError: 'Video note recording is not supported in this browser.',
    folderArchive: 'Archive',
    archiveChatAction: 'Archive chat',
    unarchiveChatAction: 'Unarchive',
    archiveChatConfirmMessage: 'Move this chat to Archive? Your messages, contacts, and call history stay saved.',
    archivedChatsEmpty: 'Archive is empty. Tap the archive button on any chat to tuck it away cleanly.',
    blockedListTitle: 'Blocked contacts',
    blockedListHint: 'Blocked people cannot call you or send you messages.',
    blockedListEmpty: 'You have not blocked any contacts.',
    activeSessionsTitle: 'Active sessions & devices',
    activeSessionsHint: 'Review active sign-ins and revoke any device you do not recognize.',
    sessionCurrentBadge: 'Current device',
    terminateSessionAction: 'Terminate',
    sessionTerminatedNotice: 'Session terminated',
    sessionLastActiveLabel: 'Last active:',
    helpFeedbackTitle: 'Help & Feedback',
    helpFeedbackHint: 'Quick answers, bug reports, feature ideas, and support contact.',
    helpFeedbackOpenButton: 'Open Help & Feedback',
    helpFaqTab: 'FAQ',
    helpFeedbackTab: 'Send feedback',
    faq1Q: 'How do voice notes and circular video messages work?',
    faq1A: 'Tap the microphone or circular camera icon beside the message box. Video notes record up to 60 seconds and play inside the circular frame with a tap.',
    faq2Q: 'How can I create stickers from photos or videos?',
    faq2A: 'Open the emoji picker → Stickers → Create sticker. You can remove the photo background, pick a shape, or trim a short looping clip from any video.',
    faq3Q: 'How do I enable message translation?',
    faq3A: 'Use the translation bar at the top of any chat or tap Translate on an individual message. Russian, Tajik, English, and Chinese are supported.',
    faq4Q: 'How can I lock the app on my device?',
    faq4A: 'Open Profile & Settings, set a 4-digit App PIN Lock, and optionally enable Face ID / fingerprint unlock.',
    faq5Q: 'What is the difference between Archive and Block?',
    faq5A: 'Archive moves a chat out of your main list without deleting anything. Blocking stops incoming messages and calls from that user.',
    feedbackCategoryLabel: 'Category',
    feedbackCatBug: 'Bug report',
    feedbackCatIdea: 'Idea',
    feedbackCatQuestion: 'Question',
    feedbackCatOther: 'Other',
    feedbackSubjectLabel: 'Subject',
    feedbackSubjectPlaceholder: 'Short summary...',
    feedbackMessageLabel: 'Details',
    feedbackMessagePlaceholder: 'Describe your question, feedback, or steps to reproduce an issue...',
    feedbackRatingLabel: 'Rate Taj Chat',
    feedbackSubmitButton: 'Submit feedback',
    feedbackSubmittedNotice: 'Thank you! Your feedback has been saved for the Taj Chat team.',
    feedbackHistoryTitle: 'My submissions',
    feedbackSupportEmailLabel: 'Support email:',
    offlineBannerTitle: 'You are offline',
    offlineBannerHint: 'Cached chats remain readable. Sending resumes once reconnected.',
    onlineRestoredNotice: 'Back online',
    pwaUpdateTitle: 'New version of Taj Chat is ready',
    pwaUpdateHint: 'Refresh now to apply the latest improvements.',
    pwaUpdateButton: 'Update',
    pwaUpdateAppAction: 'Update app',
    pwaCheckUpdateButton: 'Check for updates',
    pwaCheckingUpdateNotice: 'Checking for updates...',
    pwaUpToDateNotice: 'You are on the latest version',
    pwaOfflineSendError: 'You are offline. Reconnect to send messages.',
    qrInviteTitle: 'QR Code & Link',
    myQrCodeTitle: 'My QR Code & Link',
    myQrCodeHint: 'Share your link or QR code so others can quickly find you on Taj Chat.',
    myQrOpenButton: 'My QR code',
    groupInviteTitle: 'Invite via Link & QR',
    groupInviteHint: 'Share this link or QR code to let people join quickly.',
    qrOpenButton: 'QR & link',
    generateInviteButton: 'Create link',
    resetInviteButton: 'Reset link',
    revokeInviteButton: 'Revoke',
    copyLinkButton: 'Copy link',
    linkCopiedNotice: 'Link copied',
    joinGroupTitle: 'Chat Invitation',
    joinGroupAction: 'Join chat',
    joinMembersCount: 'members',
    inviteInvalidNotice: 'This invite link is invalid or has been revoked.',
    openProfileAction: 'Message',
    globalSearchMessagesTitle: 'Matching messages',
    globalSearchNoMessages: 'No messages matched your query',
    globalSearchMinChars: 'Type at least 2 characters to search all chats',
    mentionTitle: 'Mention member',
    mentionAllEmpty: 'No matching members',
    photoEditorTitle: 'Photo Editor',
    photoRotateAction: 'Rotate',
    photoCropOriginal: 'Original',
    photoCropSquare: '1:1',
    photoCrop43: '4:3',
    photoCrop169: '16:9',
    photoDrawMode: 'Draw',
    photoTextMode: 'Text',
    photoTextPlaceholder: 'Text on photo...',
    photoUndoAction: 'Undo',
    photoQualityStandard: 'Standard',
    photoQualityCompact: 'Compact',
    photoEstimatedSize: 'Est. size:',
    photoSendAction: 'Send photo',
    offlineQueuedBadge: 'Waiting for network',
    offlineQueueSending: 'Sending...',
    offlineQueueFailed: 'Failed to send',
    retrySendAction: 'Retry',
    viewOnceToggle: '1× View Once',
    viewOncePhotoLabel: 'Photo (1×)',
    viewOnceVideoLabel: 'Video (1×)',
    viewOnceTapToOpen: 'Tap to view',
    viewOnceOpenedLabel: 'Opened',
    viewOnceModalHint: 'View once media disappears after you close it.',
    folderLocked: 'Locked',
    lockChatAction: 'Lock chat',
    unlockChatAction: 'Unlock chat',
    lockedChatsHint: 'Locked chats are hidden from the main list and protected with your PIN.',
    lockedChatsEmpty: 'No locked chats.',
    lockedSetupPinHint: 'Set a 4-digit PIN in Profile first to protect locked chats.',
    starredMessagesTitle: 'Starred Messages',
    starMessageAction: 'Star',
    unstarMessageAction: 'Unstar',
    starredEmpty: 'You have no starred messages yet.',
    jumpToMessageAction: 'Jump',
    privacyReadReceiptsLabel: 'Read receipts',
    privacyReadReceiptsHint: 'If turned off, you won’t send or see read receipts in direct chats.',
    privacyShowAvatarLabel: 'Who can see my profile photo',
    privacyShowBioLabel: 'Who can see my About / Bio',
    broadcastsTitle: 'Broadcast Lists',
    broadcastNewButton: 'New list',
    broadcastListNamePlaceholder: 'List name (e.g. Customers)',
    broadcastRecipientsLabel: 'Recipients',
    broadcastSendPlaceholder: 'Broadcast message to all recipients...',
    broadcastSendButton: 'Send broadcast',
    broadcastSentNotice: 'Broadcast delivered',
    broadcastEmpty: 'Create a broadcast list to send a personal message to multiple contacts at once.',
    contactCardAction: 'Contact',
    contactCardMessageLabel: 'Contact',
    selectContactTitle: 'Share contact',
    writeMessageAction: 'Message',
    liveLocationModeNow: 'Current only',
    liveLocationMode15m: 'Live 15m',
    liveLocationMode1h: 'Live 1h',
    liveLocationBadge: 'LIVE',
    liveLocationStopAction: 'Stop sharing',
    liveLocationStoppedBadge: 'Ended',
    liveLocationSharingBanner: 'Live location sharing active',
    storyVideoTab: 'Video',
    storyVideoHint: 'Choose a short video clip (up to 50 MB)',
    discoverTitle: 'Communities & Channels',
    channelsCatalogTab: 'Channels Directory',
    communitiesTab: 'Communities',
    publicChannelToggle: 'Public channel (discoverable)',
    channelDescriptionLabel: 'Channel description',
    channelDescriptionPlaceholder: 'What is this channel about...',
    subscribeChannelAction: 'Subscribe',
    subscribedBadge: 'Subscribed',
    communityCreateButton: 'Create community',
    communityNamePlaceholder: 'Community name',
    communityJoinAction: 'Join',
    communityAddGroupAction: 'Add group',
    communityMembersCount: 'members',
    communityGroupsCount: 'groups',
    discoverEmpty: 'Nothing found yet.',
    qrLoginTab: 'Link via QR',
    qrLoginTitle: 'Log in with QR Code',
    qrLoginHint: 'Open Taj Chat on your phone → Profile → Link a Device and scan or paste the code.',
    qrLoginRefreshing: 'Refreshing QR...',
    qrFindTab: 'Find by QR',
    qrFindTitle: 'Find contact by QR code',
    qrFindHint: 'Scan a friend’s QR code with your camera, upload a QR image, or paste a profile link.',
    qrStartCameraButton: 'Scan with camera',
    qrStopCameraButton: 'Stop camera',
    qrUploadPhotoButton: 'Upload QR image',
    qrPastePlaceholder: 'Paste QR link or @username...',
    qrFindButton: 'Find',
    qrNotRecognizedError: 'Could not recognize a QR code in that image. Try a clearer photo.',
    qrCameraDeniedError: 'Camera access unavailable. Allow camera permission or upload a QR image.',
    qrWrongDeviceLinkHint: 'This is a device-linking QR code. Use Link via QR tab to sign in.',
    qrContactNotFoundError: 'No contact found for this QR code.',
    qrLoginToChatHint: 'Log in or register to add this contact and start chatting.',
    qrLoginAndOpenButton: 'Log in & open',
    qrRegisterAndOpenButton: 'Register & chat',
    qrPendingBanner: 'Opens right after sign-in:',
    linkDeviceButton: 'Link a device via QR',
    linkDeviceHint: 'Scan the QR code shown on your new device or paste the payload string.',
    linkDeviceInputPlaceholder: 'tajchat-link:...',
    linkDeviceConfirmButton: 'Approve sign-in',
    linkDeviceSuccessNotice: 'Device linked successfully!',
    linkDeviceScanCamera: 'Scan with camera',
    linkDeviceErrorNotice: 'Could not link device. Check the code and try again.',
    businessTitle: 'Business Tools',
    businessHint: 'Business profile, product catalog, / quick replies & away auto-reply.',
    businessEnableToggle: 'Enable Business Account',
    businessCategoryLabel: 'Business category',
    businessAddressLabel: 'Address',
    businessHoursLabel: 'Working hours',
    businessGreetingLabel: 'Greeting message',
    businessAwayToggle: 'Away auto-reply',
    businessAwayLabel: 'Away message (once per 30 min)',
    businessQuickRepliesTitle: 'Quick replies (via /)',
    businessShortcutPlaceholder: 'Shortcut (e.g. price)',
    businessReplyTextPlaceholder: 'Quick reply text...',
    businessAddQuickReply: 'Add template',
    businessCatalogTitle: 'Product & Service Catalog',
    businessItemTitlePlaceholder: 'Item title',
    businessItemPricePlaceholder: 'Price (e.g. $15)',
    businessItemDescPlaceholder: 'Short description...',
    businessAddCatalogItem: 'Add to catalog',
    businessSavedNotice: 'Business profile saved',
    businessViewProfileAction: 'Business & Catalog',
    businessAutoReplyBadge: 'Auto-reply',
    businessCatalogOrderAction: 'Ask about this item',
    businessBadge: 'Business',
    linkedDevicesTitle: 'Linked Devices',
    linkedDevicesSubtitle: 'Connect a desktop, tablet, or secondary browser via QR code or pairing link.',
    linkedDevicesEmpty: 'No other linked devices yet.',
    unlinkDeviceAction: 'Unlink',
    linkDeviceApproveTitle: 'Link new device?',
    linkDeviceApproveConfirm: 'Link device',
    copyCodeButton: 'Copy code',
    codeCopiedNotice: 'Code copied',
    crossAppShareTitle: 'Cross-app chat link',
    crossAppShareHint: 'Send this link in Telegram, WhatsApp, or any app so contacts can message you directly in Taj Chat.',
    personalLinkLabel: 'Your personal chat link',
    appLinkLabel: 'Taj Chat app link',
    notifAndSoundsTitle: 'Notifications & Sounds',
    notifInAppBannerLabel: 'In-app pop-up notifications',
    notifSendSoundsLabel: 'Send & reaction sounds',
    notifVibrationLabel: 'Vibration on notification',
    notifSoundToneLabel: 'Notification tone',
    notifNewMessageFallback: 'New message',
    testNotificationButton: 'Test sound & notification',
    testNotificationSentNotice: 'Test notification sent!',
    secondaryPhoneLabel: 'Second phone (optional)',
    secondaryPhonePlaceholder: '+992 918 00 00 00',
    saveSecondaryPhoneButton: 'Save second phone',
    secondaryPhoneSavedNotice: 'Second phone updated',
    addContactFindTab: 'Find in Taj Chat',
    addContactByPhonesTab: 'With 1–2 phones',
    contactNameLabel: 'Contact name',
    contactNamePlaceholder: 'e.g., Alisher',
    phone1Label: 'Phone 1',
    phone2Label: 'Phone 2 (optional)',
    savePhoneContactButton: 'Save contact',
    phoneBookContactsTitle: 'Saved phone contacts',
    inTajChatBadge: 'On Taj Chat',
    notInTajChatBadge: 'Not on Taj Chat yet',
    deleteContactAction: 'Delete',
    addWithTwoPhonesButton: 'Save contact with phones',
    weatherOnlineLabel: 'Live Weather',
    weatherLoading: 'Loading weather...',
    weatherError: 'Weather unavailable',
    weatherRetry: 'Retry',
    weatherFeelsLike: 'Feels like',
    weatherHumidity: 'Humidity',
    weatherWind: 'Wind',
    weatherWindUnit: 'km/h',
    weatherForecastTitle: 'Live Weather Forecast',
    weatherTodayLabel: 'Today',
    weatherTomorrowLabel: 'Tomorrow',
    weatherMyLocationBtn: 'My location',
    weatherSearchPlaceholder: 'Search city (e.g. Dushanbe, London)...',
    weatherQuickCitiesLabel: 'Quick cities',
    weatherGeoDenied: 'Location permission denied. Pick a city manually.',
    weatherSearchEmpty: 'City not found.',
    weatherUpdatedNow: 'Live',
    birthdayLabel: 'Birthday',
    birthdaysTitle: 'Birthdays',
    birthdaysSubtitle: 'Celebrate and congratulate friends in one tap.',
    birthdaysTodaySection: 'Birthdays today',
    birthdaysUpcomingSection: 'Next 30 days',
    birthdaysAllSavedSection: 'All saved dates',
    birthdaysEmptyToday: 'No contact birthdays today.',
    birthdaysEmptyUpcoming: 'No upcoming birthdays in the next 30 days.',
    birthdaysMyBirthdayTitle: 'My birthday',
    birthdaysMyBirthdayHint: 'Set your birthday so friends can celebrate with you.',
    birthdaysHappyOwnBanner: 'Happy birthday! Wishing you joy, health, and warm moments!',
    birthdaysTodayBannerPrefix: 'Birthday today:',
    birthdaysCongratulateAction: 'Congratulate',
    birthdaysComposeTitle: 'Birthday Greeting',
    birthdaysTemplateLabel: 'Greeting templates',
    birthdaysTemplate1: 'Happy birthday, {name}! Wishing you great health, happiness, and every dream come true!',
    birthdaysTemplate2: 'Happy birthday, {name}! May your home always be filled with warmth, joy, and peace!',
    birthdaysTemplate3: 'Cheers to your birthday, {name}! Wishing you bright victories, love, and smiles every day!',
    birthdaysCustomPlaceholder: 'Write your birthday wish...',
    birthdaysIncludeStickerLabel: 'Add celebration sticker',
    birthdaysSendGreetingButton: 'Send greeting',
    birthdaysGreetingSentNotice: 'Birthday greeting sent!',
    birthdaysAddLocalTitle: 'Save contact birthday',
    birthdaysSelectContactPlaceholder: 'Choose contact...',
    birthdaysSaveLocalButton: 'Save date',
    birthdaysRemoveLocalAction: 'Remove',
    birthdaysTurnsAge: 'Turns {age}',
    birthdaysInDays: 'In {days}d',
    birthdaysTodayBadge: 'Today',
    birthdaysTomorrowBadge: 'Tomorrow',
    birthdaysSavedNotice: 'Birthday saved',
    weatherPickCityLabel: 'City',
    birthdaysAppCongratsTitle: 'Happy Birthday, {name}!',
    birthdaysAppCongratsBody: 'Taj Chat wishes you a wonderful birthday! May your year be filled with health, warmth, joy, and good news every day!',
    birthdaysAppCongratsThanks: 'Thank you!',
    birthdaysTodayFriendShort: 'Birthday today!',
    soundTones: {
      taj: 'Pamir',
      pulse: 'Pulse',
      chime: 'Bell',
      soft: 'Soft',
      melody: 'Melody',
    },
    emojiCategories: {
      recent: 'Recent',
      digits: 'Numbers & Symbols',
      smileys: 'Smileys & People',
      gestures: 'Gestures',
      hearts: 'Hearts',
      animals: 'Animals',
      food: 'Food',
      travel: 'Travel',
      objects: 'Objects',
    },
    errors: {
      INVALID_USERNAME: 'Username must be 3–24 characters: Latin letters, digits, or _.',
      INVALID_DISPLAY_NAME: 'Please enter your name (1–60 characters).',
      INVALID_BIRTHDAY: 'Please enter a valid birthday date.',
      OFFER_REQUIRED: 'Please accept the Public Offer and Privacy Policy to continue.',
      INVALID_PHONE: 'Enter a valid phone number (9 to 15 digits, e.g. +992 900 00 00 00).',
      PHONE_TAKEN: 'This phone number is already registered.',
      INVALID_PASSWORD: 'Password must be at least 6 characters.',
      INVALID_CURRENT_PASSWORD: 'Your current password is incorrect.',
      PASSWORDS_MISMATCH: 'Passwords do not match.',
      INVALID_CODE: 'Invalid SMS code.',
      CODE_EXPIRED: 'Code expired (5 minutes). Request a new one.',
      CODE_INVALIDATED: 'Too many attempts (5). Request a new code.',
      CODE_NOT_FOUND: 'Request an SMS code first.',
      COOLDOWN_ACTIVE: 'Please wait before requesting another code.',
      RATE_LIMIT_EXCEEDED: 'Too many requests. Please wait a moment and try again.',
      RATE_LIMITED_LOGIN: 'Too many failed sign-in attempts. Please try again later.',
      RESET_SESSION_EXPIRED: 'Password reset session expired. Please start again.',
      USERNAME_TAKEN: 'This username is already taken.',
      INVALID_CREDENTIALS: 'Incorrect username, phone number, or password.',
      MISSING_CREDENTIALS: 'Enter your username or phone number and password.',
      SMS_DELIVERY_FAILED: 'Could not send verification code. Please check gateway settings or try again later.',
      NETWORK_ERROR: 'Server connection error.',
      GENERIC: 'Something went wrong. Please try again.',
    },
  },
  zh: {
    appName: 'Taj Chat',
    tagline: '支持多语言的快速沟通即时通讯应用。',
    loginTab: '登录',
    registerTab: '注册',
    usernameLabel: '用户名 (@username)',
    usernamePlaceholder: '例如：alisher_tj',
    loginIdentifierLabel: '用户名或手机号',
    loginIdentifierPlaceholder: '@alisher_tj 或 +992 900 00 00 00',
    phoneLabel: '手机号码',
    phonePlaceholder: '+992 900 00 00 00',
    phoneHint: '您的手机号对外隐藏，仅用于登录、找回密码和精确搜索。',
    displayNameLabel: '您的昵称',
    displayNamePlaceholder: 'Alisher Nazarov',
    bioLabel: '个人简介',
    bioPlaceholder: '城市、兴趣或个性签名',
    passwordLabel: '密码',
    passwordPlaceholder: '至少 6 个字符',
    loginButton: '登录账号',
    registerButton: '创建账号',
    forgotPasswordLink: '忘记密码？',
    resetTitle: '重置密码',
    resetStep1Hint: '请输入绑定账号的手机号码，我们将发送 6 位短信验证码。',
    sendCodeButton: '发送验证码',
    codeSentNotice: '若该手机号已注册，验证码已发送（5 分钟内有效）。',
    smsCodeLabel: '短信验证码（6 位数字）',
    smsCodePlaceholder: '000000',
    verifyCodeButton: '验证验证码',
    resendCodeButton: '重新发送验证码',
    resendInSeconds: '重新发送倒计时',
    devSmsPreviewTitle: '测试短信验证码（开发模式）',
    newPasswordLabel: '新密码',
    confirmPasswordLabel: '确认新密码',
    saveNewPasswordButton: '保存新密码',
    passwordChangedSuccess: '密码已修改',
    backToLogin: '返回登录',
    attemptsLeftLabel: '剩余尝试次数：',
    secondsShort: '秒',
    authTip: '如需测试实时聊天，可打开另一个浏览器标签页并登录第二个账号。',
    chatsTab: '聊天',
    contactsTab: '联系人',
    profileTab: '我的',
    searchChatsPlaceholder: '搜索聊天或手机号...',
    searchContactsPlaceholder: '姓名、@用户名或手机号...',
    newChatButton: '新建聊天',
    savedMessagesTitle: '收藏夹',
    savedMessagesSubtitle: '个人笔记与媒体文件',
    noChatsTitle: '暂无聊天',
    noChatsSubtitle: '请在“联系人”中查找好友或发起新对话。',
    noContactsTitle: '未找到联系人',
    noContactsSubtitle: '请尝试更换搜索关键词。',
    selectChatTitle: '选择一个聊天',
    selectChatSubtitle: '实时发送文字消息、图片和语音消息。',
    online: '在线',
    offline: '离线',
    lastSeenRecently: '最近在线',
    typing: '正在输入...',
    typingOne: '{a} 正在输入...',
    typingTwo: '{a} 和 {b} 正在输入...',
    typingMany: '{a}、{b} 还有 {count} 人正在输入...',
    membersCount: '位成员',
    messagePlaceholder: '输入消息...',
    sendPhoto: '发送图片',
    recordVoice: '录制语音消息',
    stopRecording: '发送语音',
    cancelRecording: '取消录音',
    recordingVoice: '正在录音',
    voiceMessage: '语音消息',
    photoMessage: '图片',
    noMessagesYet: '暂无消息',
    startConversationHint: '发送第一条消息、分享图片或录制语音消息吧。',
    deleteMessage: '删除',
    newChatModalTitle: '新建聊天',
    directChatMode: '私聊',
    groupChatMode: '群聊',
    groupNameLabel: '群名称',
    groupNamePlaceholder: '例如：杜尚别好友群',
    selectParticipants: '选择群成员',
    createGroupButton: '创建群聊',
    cancelButton: '取消',
    profileTitle: '个人资料',
    editProfile: '编辑资料',
    saveChanges: '保存更改',
    profileSaved: '资料已更新',
    changePhoto: '更换头像',
    languageLabel: '界面语言',
    russianName: 'Русский',
    tajikName: 'Тоҷикӣ',
    englishName: 'English',
    chineseName: '中文（简体）',
    logoutButton: '退出登录',
    accountInfo: '账号信息',
    allowFindByPhoneLabel: '允许通过手机号找到我',
    allowFindByPhoneHint: '其他人可通过完整手机号搜到您的资料，手机号本身会保持隐藏。',
    bindPhoneButton: '短信验证手机号',
    phoneVerifiedBadge: '已验证',
    phoneBindSuccess: '手机号已验证并绑定',
    missingPhoneBanner: '请在个人资料中添加并验证手机号，以便找回密码。',
    addPhoneAction: '添加',
    dbReadyNote: '已连接实时服务器（WebSocket + REST API），并内置可切换至 PostgreSQL 或 Firebase 的数据库适配层。',
    micPermissionError: '无法访问麦克风，请在浏览器设置中允许麦克风权限。',
    uploadError: '文件上传失败，请检查文件格式和大小（最大 10 MB）。',
    photoCaptionPlaceholder: '添加说明文字（可选）...',
    sendAsFileAction: '作为文件发送',
    originalQualityBadge: '原图/原文件画质',
    openOriginalAction: '查看原文件',
    downloadOriginalAction: '下载原文件',
    fileTooLargeError: '文件过大，最大支持 50 MB。',
    unsupportedFileTypeError: '不支持该文件类型，请选择图片、视频或文档（PDF、DOCX、XLSX、TXT、ZIP）。',
    fileEmptyError: '所选文件为空。',
    fileMessageLabel: '文件',
    fileCaptionPlaceholder: '文件备注（可选）...',
    attachMenuLabel: '附件',
    geolocationAction: '位置',
    geolocationModalTitle: '发送当前位置？',
    geolocationLoading: '正在定位…',
    geolocationAddressLoading: '正在解析地点名称…',
    geolocationAddressUnknown: '未获取到地点名称 — 将发送经纬度坐标',
    geolocationCoordinatesLabel: '坐标',
    geolocationAccuracyLabel: '精度',
    geolocationConfirmSend: '发送位置',
    geolocationPermissionDenied: '定位权限被拒绝，请在浏览器设置中开启位置权限后重试。',
    geolocationUnavailable: '当前设备或浏览器不支持定位功能。',
    geolocationTimeout: '获取位置超时，请重试。',
    locationMessageLabel: '位置',
    openOnMapAction: '在地图中打开',
    geolocationCaptionPlaceholder: '位置备注（可选）...',
    sendButton: '发送',
    closeButton: '关闭',
    backButton: '返回',
    today: '今天',
    yesterday: '昨天',
    startChatAction: '发消息',
    addToContactsAction: '添加为联系人',
    inContactsBadge: '已在联系人中',
    savedContactsSectionTitle: '我的联系人',
    otherUsersSectionTitle: '全部用户',
    addContactButton: '添加联系人',
    addContactModalSubtitle: '按姓名、@用户名或手机号查找好友，然后点击“添加为联系人”。',
    refreshContactsAction: '刷新',
    noSavedContactsHint: '通过“添加联系人”或下方列表添加好友后，他们会固定显示在这里。',
    showAllContactsAction: '显示全部',
    phoneNotFoundTitle: '未找到该手机号对应的用户，对方可能尚未注册。',
    phoneSearchSectionTitle: 'Taj Chat 手机号查询',
    phoneSearchRegistered: '已在 Taj Chat 注册',
    phoneSearchYourNumber: '这是您的号码 — 已在 Taj Chat 注册',
    phoneSearchNotRegistered: '未在 Taj Chat 注册',
    phoneSearchEnterMore: '请输入完整手机号（至少 9 位数字）',
    phoneSearchOpenChat: '发消息',
    inviteToTajChatButton: '邀请加入 Taj Chat',
    inviteShareText: '你好！快来 Taj Chat 和我一起聊天吧 — 快速好用的即时通讯与通话应用：',
    inviteCopiedNotice: '邀请文案与链接已复制',
    shareInviteTitle: '分享邀请',
    copyInviteButton: '复制邀请链接',
    chatSettingsTitle: '聊天设置',
    hideChatAction: '隐藏聊天',
    hideChatConfirmMessage: '确定隐藏此聊天吗？您之后可以在设置中恢复显示',
    hiddenChatsTitle: '已隐藏的聊天',
    hiddenChatsSubtitle: '隐藏的对话不会显示在主列表中，但消息和通话记录仍会保留。',
    noHiddenChats: '没有隐藏的聊天',
    unhideChatAction: '恢复显示',
    translateBarTitle: '消息翻译',
    autoTranslateToggle: '自动翻译消息',
    translationTargetLabel: '翻译为',
    translationPrefix: '翻译：',
    translatingStatus: '正在翻译…',
    translationFailed: '翻译失败',
    translationNotConfigured: '请启动服务器并配置翻译 API 密钥。',
    translationTemporarilyUnavailable: '翻译服务暂时不可用',
    translateAction: '翻译',
    speakTranslationAction: '朗读',
    stopSpeakingAction: '停止',
    speakingLoadingStatus: '正在合成语音…',
    ttsUnavailableNotice: '语音朗读暂时不可用',
    blockedContactStatus: '已屏蔽该联系人',
    blockContactAction: '屏蔽联系人',
    unblockContactAction: '解除屏蔽',
    blockConfirmMessage: '确定屏蔽此联系人吗？屏蔽后您将无法向对方发消息，对方的新消息和通知也会被隐藏。',
    unblockConfirmMessage: '确定解除屏蔽此联系人吗？之后您可以正常互发消息并接收通知。',
    blockedComposerNotice: '已屏蔽该联系人，解除屏蔽后即可发送消息。',
    directoryContactLabel: '社区用户',
    callVoiceButton: '语音通话',
    callVideoButton: '视频通话',
    callingStatus: '正在呼叫...',
    incomingVoiceCall: '语音来电',
    incomingVideoCall: '视频来电',
    acceptCall: '接听',
    declineCall: '拒绝',
    cancelCall: '取消',
    endCall: '挂断',
    muteMic: '静音',
    unmuteMic: '取消静音',
    disableCamera: '关闭摄像头',
    enableCamera: '开启摄像头',
    switchCamera: '切换摄像头',
    speakerphone: '扬声器',
    videoEffectsButton: '特效',
    videoEffectsTitle: '视频特效',
    effectNone: '无特效',
    effectBlur: '背景虚化',
    effectGrayscale: '黑白滤镜',
    effectSepia: '复古棕',
    effectMirror: '镜像翻转',
    disableEffectButton: '关闭特效',
    callNoAnswer: '无人接听',
    callUserOffline: '对方不在线',
    callUserBusy: '对方正忙',
    callRejected: '对方已拒绝',
    callEnded: '通话已结束',
    callConnecting: '正在连接...',
    callPermissionTitle: '需要麦克风和摄像头权限',
    callPermissionBodyMic: '请允许访问麦克风以进行语音通话。',
    callPermissionBodyCamMic: '请允许访问摄像头和麦克风以进行视频通话。',
    callPermissionHttpsHint: '浏览器通话仅在安全的 HTTPS 连接下可用。',
    callPermissionSteps:
      '开启方法：点击浏览器地址栏左侧的锁形（或网站设置）图标 →「权限」→ 开启「麦克风」和「摄像头」，然后刷新页面。在手机上也请检查 系统设置 → 应用 → 浏览器 → 权限。',
    tryAgainButton: '重试',
    callHistoryVoice: '语音通话',
    callHistoryVideo: '视频通话',
    callHistoryMissed: '未接来电',
    minShort: '分',
    secShort: '秒',
    emojiButtonLabel: '表情',
    emojiSearchPlaceholder: '搜索表情...',
    emojiNoResults: '未找到表情',
    emojiRecentEmpty: '最近使用的表情将显示在这里',
    addReactionLabel: '添加回应',
    moreReactionsLabel: '更多表情',
    callsTab: '通话',
    noCallsTitle: '暂无通话记录',
    noCallsSubtitle: '您的语音和视频通话记录将显示在这里。',
    callOutgoing: '呼出',
    callIncoming: '呼入',
    themeLabel: '外观主题',
    themeDark: '深色模式',
    themeLight: '浅色模式',
    msgStatusSent: '已发送',
    msgStatusDelivered: '已送达',
    msgStatusRead: '已读',
    notifPromptTitle: 'Taj Chat 消息通知',
    notifPromptBody: '开启通知以免错过重要消息和来电',
    notifEnableButton: '开启',
    notifLaterButton: '稍后',
    notificationsTitle: '通知设置',
    notifMessagesLabel: '消息通知',
    notifCallsLabel: '来电通知',
    notifSoundLabel: '提示音',
    notifShowTextLabel: '显示消息内容',
    notifShowTextHint: '关闭后，通知中仅显示“新消息”。',
    notifActiveBadge: '推送已开启',
    notifEnableNow: '开启推送通知',
    notifDeniedHint:
      '浏览器已禁止通知。开启方法：点击地址栏旁的锁形（或设置）图标 →「权限」→「通知」→「允许」，然后刷新页面。',
    notifUnsupportedNote:
      '当前环境不支持推送通知（需要安全的 HTTPS 地址和 Service Worker 支持）。',
    installSectionTitle: '下载应用',
    installSectionHint: '将 Taj Chat 安装到手机或电脑，启动更快且通知更稳定。',
    installAppButton: '下载应用',
    installInstalledBadge: '已安装',
    installIosHint: '点击“分享”，然后选择“添加到主屏幕”',
    installIosSteps:
      '在 iPhone 和 iPad 上，需先将应用添加到主屏幕才能使用推送通知：点击底部的 Safari「分享」菜单，选择「添加到主屏幕」。',
    installModalTitle: '下载 Taj Chat',
    installModalAndroidSteps:
      '打开浏览器右上角菜单 (⋮)，选择“安装应用”或“添加到主屏幕”。',
    installModalDesktopSteps:
      '点击浏览器地址栏右侧的安装图标，或打开菜单 (⋮) →「安装 Taj Chat」。',
    installModalOpenInBrowserNote:
      '如果是在 Telegram 等应用内浏览器打开，请先在 Safari 或 Chrome 中打开。',
    replyAction: '回复',
    replyingToLabel: '回复',
    replyPhotoLabel: '图片',
    replyVoiceLabel: '语音消息',
    replyFileLabel: '文件',
    replyLocationLabel: '位置',
    editMessageAction: '编辑',
    editingMessageLabel: '正在编辑消息',
    editedBadge: '已编辑',
    saveEditButton: '保存',
    forwardAction: '转发',
    forwardModalTitle: '转发消息',
    forwardSelectChatsHint: '选择要转发到的聊天',
    forwardedFromLabel: '转发自',
    forwardConfirmButton: '转发',
    forwardedNotice: '消息已转发',
    searchInChatPlaceholder: '搜索聊天记录...',
    searchInChatLabel: '搜索消息',
    searchNoMatches: '无匹配结果',
    pinMessageAction: '置顶消息',
    unpinMessageAction: '取消置顶',
    pinnedMessageLabel: '置顶消息',
    pinChatAction: '置顶聊天',
    unpinChatAction: '取消置顶',
    chatActionPinContact: '置顶联系人',
    chatActionUnpinContact: '取消置顶联系人',
    chatActionHide: '隐藏联系人',
    chatActionForward: '转发',
    chatActionReply: '回复',
    chatActionDelete: '删除',
    chatActionCopied: '已复制，可转发',
    documentMessageLabel: '文档',
    transcribeVoiceAction: '转文字',
    transcribingVoiceStatus: '正在识别语音…',
    voiceTranscriptLabel: '文字内容：',
    voiceTranscriptEmpty: '未识别到语音',
    transcribeUnavailableNotice: '语音转文字暂时不可用',
    groupManageTitle: '群组管理',
    groupTitleLabel: '群聊名称',
    saveGroupTitleButton: '保存名称',
    addMembersAction: '添加成员',
    addMembersModalTitle: '添加到群组',
    removeMemberAction: '移出',
    leaveGroupAction: '退出群聊',
    leaveGroupConfirm: '确定要退出该群聊吗？',
    groupCreatorBadge: '群主',
    groupInvitePrivacyError: '该用户在隐私设置中禁止他人将其拉入群聊。',
    noAvailableMembers: '暂无可添加的联系人',
    privacySettingsTitle: '隐私设置',
    privacyShowLastSeenLabel: '谁可以查看我的在线状态和最后上线时间',
    privacyAllowCallsLabel: '谁可以给我打电话',
    privacyAllowGroupInvitesLabel: '谁可以将我添加到群聊',
    privacyEveryone: '所有人',
    privacyContacts: '我的联系人',
    privacyNobody: '不允许任何人',
    appearanceSettingsTitle: '聊天个性化',
    wallpaperLabel: '聊天背景',
    wallpaperDefault: '经典默认',
    wallpaperAurora: '极光紫蓝',
    wallpaperMidnight: '午夜深邃',
    wallpaperEmerald: '翡翠青绿',
    wallpaperWarm: '暖阳晚霞',
    fontSizeLabel: '消息字体大小',
    fontSizeSmall: '小号',
    fontSizeMedium: '标准',
    fontSizeLarge: '大号',
    showWatermarkLabel: '聊天背景显示对方头像水印',
    showWatermarkHint: '在聊天窗口中央显示半透明的联系人头像。',
    folderAll: '全部',
    folderDirect: '私聊',
    folderGroups: '群聊',
    folderUnread: '未读',
    muteChatAction: '消息免打扰',
    unmuteChatAction: '取消免打扰',
    chatMutedBadge: '已静音',
    pollAction: '投票',
    createPollTitle: '发起投票',
    pollQuestionLabel: '问题',
    pollQuestionPlaceholder: '例如：今天几点见面？',
    pollOptionsLabel: '选项',
    pollOptionPlaceholder: '选项',
    pollAddOption: '添加选项',
    pollMultiChoiceLabel: '允许多选',
    pollCreateButton: '发布投票',
    pollVotesCount: '票',
    pollMessageLabel: '投票',
    disappearingTitle: '阅后定时销毁',
    disappearingOff: '关闭',
    disappearing24h: '24 小时',
    disappearing7d: '7 天',
    disappearingNotice: '消息自动销毁：',
    shareScreenAction: '共享屏幕',
    stopScreenShareAction: '停止共享',
    screenSharingBadge: '正在共享屏幕',
    groupCallVoiceButton: '群语音通话',
    groupCallVideoButton: '群视频通话',
    groupCallTitle: '群组通话',
    groupCallJoinButton: '加入通话',
    groupCallLeaveButton: '离开',
    groupCallActiveBanner: '群组通话进行中',
    groupCallParticipantsCount: '人已加入',
    incomingGroupCall: '邀请您加入群组通话',
    storiesTitle: '动态故事',
    myStoryLabel: '我的动态',
    addStoryButton: '发布',
    storyTextTab: '文字',
    storyPhotoTab: '图片',
    storyTextPlaceholder: '分享 24 小时后自动消失的状态或心情...',
    storyPublishButton: '发布 24 小时动态',
    storyEmptyHint: '和好友分享今天的生活点滴',
    storyViewedBy: '浏览人数：',
    deleteStoryAction: '删除动态',
    storyJustNow: '刚刚',
    pinLockTitle: '应用 PIN 码锁',
    pinLockHint: '在此设备上使用 4 位数字密码保护您的聊天记录。',
    pinEnableButton: '设置 PIN 码',
    pinChangeButton: '修改 PIN 码',
    pinDisableButton: '关闭 PIN 码',
    pinEnterTitle: '输入 PIN 码',
    pinSetNewTitle: '设置 4 位 PIN 码',
    pinConfirmTitle: '确认 PIN 码',
    pinWrongCode: 'PIN 码错误',
    pinMismatch: '两次输入的密码不一致，请重试',
    pinEnabledBadge: '已开启锁定',
    lockAppNowButton: '立即锁定',
    pinDisabledNotice: 'PIN 码锁已关闭',
    appIconTitle: 'Taj Chat 图标配色',
    appIconSubtitle: '选择应用图标样式（#1–#7 或经典款）。',
    appIconDefault: '经典原版',
    appIconVariant1: '#1 靛蓝薄荷',
    appIconVariant2: '#2 碧青深蓝',
    appIconVariant3: '#3 翡翠青柠',
    appIconVariant4: '#4 珊瑚海蓝',
    appIconVariant5: '#5 橘橙紫罗兰',
    appIconVariant6: '#6 石墨翡翠',
    appIconVariant7: '#7 琥珀玫红',
    cloudSyncTitle: '云端同步 (Google)',
    cloudSyncHint: '将语言、聊天外观、图标配色及偏好设置备份至云端，方便跨设备恢复。',
    cloudSyncConnectButton: '使用 Google 登录',
    cloudSyncNowButton: '立即备份到云端',
    cloudSyncRestoreButton: '从云端恢复',
    cloudSyncDisconnectButton: '断开连接',
    cloudSyncSavedNotice: '设置已保存至云端',
    cloudSyncRestoredNotice: '已从云端恢复设置',
    cloudSyncEmptyNotice: '云端暂未找到备份设置',
    cloudSyncErrorNotice: '云端同步失败',
    accountSecurityTitle: '账号与会话安全',
    accountSecurityHint: '修改登录密码或一键注销所有其他设备的活动会话。',
    changePasswordButton: '修改密码',
    currentPasswordLabel: '当前密码',
    accountNewPasswordLabel: '新密码',
    confirmNewPasswordLabel: '确认新密码',
    accountSavePasswordButton: '更新密码',
    passwordUpdatedNotice: '密码已更新，旧设备会话已退出',
    logoutOtherSessionsButton: '退出所有其他设备',
    logoutOtherSessionsNotice: '已退出所有其他设备和会话',
    channelChatMode: '频道',
    createChannelButton: '创建频道',
    channelNamePlaceholder: '频道名称',
    channelBadge: '频道',
    channelReadOnlyNotice: '仅频道管理员可在此发布消息',
    channelSubscribersCount: '位订阅者',
    channelPostForbiddenError: '仅频道管理员可以发布消息。',
    adminBadge: '管理员',
    promoteAdminAction: '设为管理员',
    demoteAdminAction: '取消管理员',
    onlyAdminsEditToggle: '仅管理员可修改名称',
    onlyAdminsInviteToggle: '仅管理员可添加成员',
    sharedMediaButton: '共享媒体与链接',
    sharedMediaTitle: '共享媒体与链接',
    mediaTabVisual: '图片',
    mediaTabVoice: '语音',
    mediaTabFiles: '文件',
    mediaTabLinks: '链接',
    mediaTabEmpty: '该分类下暂无共享内容',
    scheduleSendButton: '定时发送',
    scheduledModalTitle: '定时消息',
    scheduleDateTimeLabel: '发送日期与时间',
    scheduleConfirmButton: '定时发送',
    scheduledEmpty: '暂无待发送的定时消息',
    schedulePreset15m: '15 分钟后',
    schedulePreset1h: '1 小时后',
    schedulePresetTomorrow: '明天 09:00',
    scheduledAddedNotice: '已设置定时消息',
    scheduledInvalidTimeNotice: '请选择至少 1 分钟后的时间',
    emojiTabLabel: '表情',
    stickerTabLabel: '贴纸',
    gifTabLabel: 'GIF',
    stickerMessageLabel: '贴纸',
    createStickerButton: '制作贴纸',
    createStickerTitle: '贴纸制作',
    myStickersSection: '我的贴纸',
    stickerChoosePhoto: '选择照片',
    stickerChangePhoto: '更换照片',
    stickerRemovePhoto: '不用照片',
    stickerShapeLabel: '形状',
    stickerShapeSquare: '方形',
    stickerShapeCircle: '圆形',
    stickerShapeHeart: '爱心',
    stickerShapeStar: '星形',
    stickerRemoveBgLabel: '移除背景',
    stickerBgToleranceLabel: '容差',
    stickerOutlineLabel: '描边',
    stickerOutlineWhite: '白色',
    stickerOutlinePurple: '紫色',
    stickerOutlineNone: '无',
    stickerTextPlaceholder: '贴纸文字（可选）...',
    stickerLabelPlaceholder: '贴纸名称（例如：你好）',
    stickerZoomLabel: '缩放',
    stickerDragHint: '拖动调整照片位置',
    stickerSaveAction: '保存',
    stickerSaveAndSendAction: '发送贴纸',
    stickerLimitError: '已达到贴纸上限（50 个），请先删除不需要的贴纸。',
    deleteCustomStickerLabel: '删除贴纸',
    stickerChooseVideo: '选择视频',
    stickerRemoveVideo: '移除视频',
    stickerVideoTrimLabel: '截取片段',
    stickerVideoStartLabel: '开始',
    stickerVideoDurationLabel: '时长',
    stickerVideoRendering: '正在截取贴纸...',
    stickerVideoUnsupportedError: '当前浏览器无法处理该视频，请尝试其他 MP4/WebM 视频。',
    stickerVideoTooShortHint: '片段时长 0.6 – 3.5 秒 · 循环播放',
    aiSummaryButton: 'AI 摘要',
    aiSummaryTitle: 'AI 对话摘要',
    aiSummaryRecentTab: '最近消息',
    aiSummaryUnreadTab: '仅未读消息',
    aiSummaryLoading: '正在提炼对话要点…',
    aiSummaryUnavailable: 'AI 摘要服务暂时不可用或未配置密钥。',
    aiSummaryEmpty: '暂无可用于生成摘要的文本消息。',
    aiSummaryMessagesCount: '已分析消息数：',
    exportChatTitle: '导出聊天记录',
    exportChatTxtButton: '下载 .TXT',
    exportChatJsonButton: '下载 .JSON',
    biometricTitle: '生物识别 / Passkey',
    biometricHint: '使用面容 ID、触控 ID 或指纹快速解锁应用。',
    biometricEnableButton: '开启生物识别',
    biometricDisableButton: '关闭生物识别',
    biometricUnlockButton: '使用生物识别解锁',
    biometricEnabledBadge: '已启用生物识别',
    biometricUnavailableNotice: '当前浏览器或窗口环境不支持生物识别。',
    biometricFailedNotice: '生物识别验证失败，请输入 PIN 码。',
    legalSectionTitle: '隐私条款与注销账号',
    privacyPolicyLink: '隐私政策',
    termsOfServiceLink: '服务条款',
    offerLink: '公开要约',
    deleteAccountLink: '永久注销账号与数据',
    deleteAccountTitle: '永久删除账号',
    deleteAccountHint: '您的个人资料、联系人、私聊记录、通知订阅及登录会话将被永久清除且无法恢复。',
    deleteAccountButton: '删除账号',
    deleteAccountConfirmHint: '请输入当前密码以确认操作，删除后无法恢复。',
    deleteAccountPasswordPlaceholder: '当前密码',
    deleteAccountSuccess: '您的账号及相关数据已永久删除。',
    backToAppButton: '返回 Taj Chat',
    copyPublicUrlButton: '复制链接',
    releaseUrlsLabel: 'Google Play Console 公开链接',
    recordVideoNote: '录制圆形视频消息',
    videoNoteMessage: '视频消息',
    replyVideoNoteLabel: '视频消息',
    videoNoteRecordingHint: '正在录制视频消息 · 最长 60 秒',
    videoNoteFlipCamera: '切换摄像头',
    videoNoteCamPermissionError: '无法访问摄像头或麦克风，请在浏览器设置中开启权限。',
    videoNoteUnsupportedError: '当前浏览器不支持录制视频消息。',
    folderArchive: '归档',
    archiveChatAction: '归档聊天',
    unarchiveChatAction: '取消归档',
    archiveChatConfirmMessage: '要将此聊天移入归档吗？聊天记录、联系人和通话记录均会保留。',
    archivedChatsEmpty: '归档列表为空。点击任意聊天上的归档按钮即可收纳对话。',
    blockedListTitle: '黑名单',
    blockedListHint: '被屏蔽的联系人无法给您拨打电话或发送消息。',
    blockedListEmpty: '黑名单暂无联系人。',
    activeSessionsTitle: '活跃会话与设备',
    activeSessionsHint: '查看已登录设备，并随时终止陌生会话。',
    sessionCurrentBadge: '当前设备',
    terminateSessionAction: '下线',
    sessionTerminatedNotice: '已终止该会话',
    sessionLastActiveLabel: '最近活跃：',
    helpFeedbackTitle: '帮助与反馈',
    helpFeedbackHint: '常见问题解答、问题反馈与支持邮箱。',
    helpFeedbackOpenButton: '打开帮助与反馈',
    helpFaqTab: '常见问题 (FAQ)',
    helpFeedbackTab: '提交反馈',
    faq1Q: '如何使用语音和圆形视频消息？',
    faq1A: '点击输入框右侧的麦克风或相机图标即可录制。圆形视频消息最长支持 60 秒，在聊天中轻触即可播放。',
    faq2Q: '如何用照片或视频制作贴纸？',
    faq2A: '打开表情面板 →「贴纸」→「制作贴纸」，可去除照片背景、选择形状，或从视频中截取循环片段。',
    faq3Q: '如何开启消息翻译？',
    faq3A: '在任意聊天顶部开启翻译栏，或点击单条消息的「翻译」按钮，支持俄语、塔吉克语、英语和中文。',
    faq4Q: '如何为应用设置密码锁？',
    faq4A: '在「我的」设置中开启 4 位 PIN 锁，还可绑定人脸或指纹生物识别解锁。',
    faq5Q: '归档与黑名单有什么区别？',
    faq5A: '归档会将对话隐藏到归档文件夹但保留全部历史记录；加入黑名单会拦截对方的消息和来电。',
    feedbackCategoryLabel: '反馈类型',
    feedbackCatBug: '问题反馈',
    feedbackCatIdea: '功能建议',
    feedbackCatQuestion: '使用咨询',
    feedbackCatOther: '其他',
    feedbackSubjectLabel: '标题',
    feedbackSubjectPlaceholder: '简要描述问题或建议...',
    feedbackMessageLabel: '详细说明',
    feedbackMessagePlaceholder: '请填写您的具体意见或遇到问题的操作步骤...',
    feedbackRatingLabel: '应用评分',
    feedbackSubmitButton: '发送反馈',
    feedbackSubmittedNotice: '感谢！您的反馈已保存并提交给 Taj Chat 团队。',
    feedbackHistoryTitle: '我的提交记录',
    feedbackSupportEmailLabel: '支持邮箱：',
    offlineBannerTitle: '当前处于离线状态',
    offlineBannerHint: '可浏览已加载的聊天内容，恢复联网后即可发送消息。',
    onlineRestoredNotice: '网络连接已恢复',
    pwaUpdateTitle: 'Taj Chat 有新版本可用',
    pwaUpdateHint: '点击更新即可体验最新功能与优化。',
    pwaUpdateButton: '立即更新',
    pwaUpdateAppAction: '更新应用',
    pwaCheckUpdateButton: '检查更新',
    pwaCheckingUpdateNotice: '正在检查更新...',
    pwaUpToDateNotice: '当前已是最新版本',
    pwaOfflineSendError: '当前离线，请连接网络后再发送。',
    qrInviteTitle: '二维码与链接',
    myQrCodeTitle: '我的二维码与链接',
    myQrCodeHint: '分享链接或展示二维码，让好友在 Taj Chat 快速找到您。',
    myQrOpenButton: '我的二维码',
    groupInviteTitle: '链接与二维码邀请',
    groupInviteHint: '分享链接或二维码，方便成员快速加入群聊或频道。',
    qrOpenButton: '二维码与链接',
    generateInviteButton: '生成邀请链接',
    resetInviteButton: '重置链接',
    revokeInviteButton: '撤销链接',
    copyLinkButton: '复制链接',
    linkCopiedNotice: '链接已复制',
    joinGroupTitle: '聊天邀请',
    joinGroupAction: '加入聊天',
    joinMembersCount: '位成员',
    inviteInvalidNotice: '邀请链接无效或已被撤销。',
    openProfileAction: '发消息',
    globalSearchMessagesTitle: '匹配的消息',
    globalSearchNoMessages: '未找到相关消息',
    globalSearchMinChars: '输入至少 2 个字符以搜索所有聊天消息',
    mentionTitle: '提及成员',
    mentionAllEmpty: '没有匹配的成员',
    photoEditorTitle: '图片编辑器',
    photoRotateAction: '旋转',
    photoCropOriginal: '原图',
    photoCropSquare: '1:1',
    photoCrop43: '4:3',
    photoCrop169: '16:9',
    photoDrawMode: '画笔',
    photoTextMode: '文字',
    photoTextPlaceholder: '图片上的文字...',
    photoUndoAction: '撤销',
    photoQualityStandard: '标准画质',
    photoQualityCompact: '压缩省流',
    photoEstimatedSize: '预估大小：',
    photoSendAction: '发送图片',
    offlineQueuedBadge: '等待网络',
    offlineQueueSending: '发送中...',
    offlineQueueFailed: '发送失败',
    retrySendAction: '重试',
    viewOnceToggle: '1× 阅后即焚',
    viewOncePhotoLabel: '图片 (1×)',
    viewOnceVideoLabel: '视频 (1×)',
    viewOnceTapToOpen: '点击查看',
    viewOnceOpenedLabel: '已查看',
    viewOnceModalHint: '阅后即焚媒体在关闭后将自动清除。',
    folderLocked: '已锁定',
    lockChatAction: '锁定聊天',
    unlockChatAction: '取消锁定',
    lockedChatsHint: '已锁定的聊天已从主列表隐藏，需要 PIN 码解锁查看。',
    lockedChatsEmpty: '暂无锁定的聊天。',
    lockedSetupPinHint: '请先在“我的”设置 4 位 PIN 码以保护锁定聊天。',
    starredMessagesTitle: '星标消息',
    starMessageAction: '标星',
    unstarMessageAction: '取消标星',
    starredEmpty: '您还没有收藏任何星标消息。',
    jumpToMessageAction: '定位',
    privacyReadReceiptsLabel: '已读回执（蓝勾）',
    privacyReadReceiptsHint: '关闭后，您在私聊中也将无法查看对方的已读回执。',
    privacyShowAvatarLabel: '谁可以查看我的头像',
    privacyShowBioLabel: '谁可以查看我的个人简介',
    broadcastsTitle: '群发广播列表',
    broadcastNewButton: '新建列表',
    broadcastListNamePlaceholder: '列表名称（如：重要客户）',
    broadcastRecipientsLabel: '接收联系人',
    broadcastSendPlaceholder: '输入要群发给所有人的消息...',
    broadcastSendButton: '一键群发',
    broadcastSentNotice: '群发消息已送达',
    broadcastEmpty: '创建广播列表，即可向多位联系人单独发送相同消息。',
    contactCardAction: '名片',
    contactCardMessageLabel: '联系人名片',
    selectContactTitle: '分享联系人名片',
    writeMessageAction: '发消息',
    liveLocationModeNow: '当前位置',
    liveLocationMode15m: '实时 15 分钟',
    liveLocationMode1h: '实时 1 小时',
    liveLocationBadge: 'LIVE',
    liveLocationStopAction: '停止共享',
    liveLocationStoppedBadge: '已结束',
    liveLocationSharingBanner: '正在共享实时位置',
    storyVideoTab: '视频',
    storyVideoHint: '选择短视频片段（最大 50 MB）',
    discoverTitle: '社群与公开频道',
    channelsCatalogTab: '频道目录',
    communitiesTab: '社群',
    publicChannelToggle: '公开频道（可在目录中发现）',
    channelDescriptionLabel: '频道简介',
    channelDescriptionPlaceholder: '介绍一下这个频道...',
    subscribeChannelAction: '订阅',
    subscribedBadge: '已订阅',
    communityCreateButton: '创建社群',
    communityNamePlaceholder: '社群名称',
    communityJoinAction: '加入',
    communityAddGroupAction: '关联群聊',
    communityMembersCount: '位成员',
    communityGroupsCount: '个群聊',
    discoverEmpty: '暂无匹配内容。',
    qrLoginTab: '扫码登录',
    qrLoginTitle: '二维码扫码登录',
    qrLoginHint: '在手机打开 Taj Chat → 我的 → 关联新设备，扫描二维码或粘贴代码。',
    qrLoginRefreshing: '正在刷新二维码...',
    qrFindTab: '扫码找人',
    qrFindTitle: '通过二维码查找联系人',
    qrFindHint: '用相机扫描好友二维码、上传二维码截图，或粘贴个人主页链接。',
    qrStartCameraButton: '相机扫码',
    qrStopCameraButton: '停止相机',
    qrUploadPhotoButton: '上传二维码图片',
    qrPastePlaceholder: '粘贴二维码链接或 @用户名...',
    qrFindButton: '查找',
    qrNotRecognizedError: '未能识别图片中的二维码，请换一张更清晰的图片重试。',
    qrCameraDeniedError: '无法访问相机，请允许权限或直接上传二维码图片。',
    qrWrongDeviceLinkHint: '这是设备关联二维码，如需登录请切换至“扫码登录”。',
    qrContactNotFoundError: '未找到该二维码对应的联系人。',
    qrLoginToChatHint: '登录或注册后即可添加该联系人并开始聊天。',
    qrLoginAndOpenButton: '登录并打开',
    qrRegisterAndOpenButton: '注册并聊天',
    qrPendingBanner: '登录后将自动打开联系人：',
    linkDeviceButton: '关联新设备 (QR)',
    linkDeviceHint: '扫描新设备登录页的二维码，或直接粘贴二维码字符串。',
    linkDeviceInputPlaceholder: 'tajchat-link:...',
    linkDeviceConfirmButton: '确认授权登录',
    linkDeviceSuccessNotice: '设备关联成功！',
    linkDeviceScanCamera: '使用摄像头扫码',
    linkDeviceErrorNotice: '关联失败，请检查代码后重试。',
    businessTitle: '商业账号工具',
    businessHint: '商业资料、商品目录、/ 快捷回复及离开自动回复。',
    businessEnableToggle: '开启商业账号',
    businessCategoryLabel: '行业类别',
    businessAddressLabel: '店铺地址',
    businessHoursLabel: '营业时间',
    businessGreetingLabel: '欢迎语',
    businessAwayToggle: '离开自动回复',
    businessAwayLabel: '自动回复内容（每 30 分钟触发一次）',
    businessQuickRepliesTitle: '快捷回复（输入 / 触发）',
    businessShortcutPlaceholder: '快捷词（如 price）',
    businessReplyTextPlaceholder: '回复内容...',
    businessAddQuickReply: '添加模板',
    businessCatalogTitle: '商品与服务目录',
    businessItemTitlePlaceholder: '商品名称',
    businessItemPricePlaceholder: '价格（如 150 元）',
    businessItemDescPlaceholder: '简短描述...',
    businessAddCatalogItem: '添加到目录',
    businessSavedNotice: '商业资料已保存',
    businessViewProfileAction: '商业资料与目录',
    businessAutoReplyBadge: '自动回复',
    businessCatalogOrderAction: '咨询此商品',
    businessBadge: '商业',
    linkedDevicesTitle: '已关联设备',
    linkedDevicesSubtitle: '通过二维码或配对链接绑定电脑、平板或其他浏览器。',
    linkedDevicesEmpty: '暂无其他已关联设备。',
    unlinkDeviceAction: '解除关联',
    linkDeviceApproveTitle: '要关联新设备吗？',
    linkDeviceApproveConfirm: '确认关联',
    copyCodeButton: '复制代码',
    codeCopiedNotice: '代码已复制',
    crossAppShareTitle: '跨应用聊天链接',
    crossAppShareHint: '将此链接发送到微信、Telegram 或 WhatsApp，好友即可直接在 Taj Chat 与您聊天。',
    personalLinkLabel: '您的个人聊天链接',
    appLinkLabel: 'Taj Chat 应用链接',
    notifAndSoundsTitle: '通知与提示音',
    notifInAppBannerLabel: '应用内弹窗通知',
    notifSendSoundsLabel: '发送与表情提示音',
    notifVibrationLabel: '收到消息时振动',
    notifSoundToneLabel: '通知铃声',
    notifNewMessageFallback: '新消息',
    testNotificationButton: '测试声音与通知',
    testNotificationSentNotice: '已发送测试通知！',
    secondaryPhoneLabel: '第二个手机号（可选）',
    secondaryPhonePlaceholder: '+992 918 00 00 00',
    saveSecondaryPhoneButton: '保存第二个号码',
    secondaryPhoneSavedNotice: '第二个号码已更新',
    addContactFindTab: '在 Taj Chat 查找',
    addContactByPhonesTab: '添加 1–2 个号码',
    contactNameLabel: '联系人姓名',
    contactNamePlaceholder: '例如：Alisher',
    phone1Label: '手机号 1',
    phone2Label: '手机号 2（可选）',
    savePhoneContactButton: '保存联系人',
    phoneBookContactsTitle: '带号码的联系人',
    inTajChatBadge: '已在 Taj Chat',
    notInTajChatBadge: '尚未注册 Taj Chat',
    deleteContactAction: '删除',
    addWithTwoPhonesButton: '保存带号码的联系人',
    weatherOnlineLabel: '实时天气',
    weatherLoading: '正在加载天气...',
    weatherError: '无法获取天气信息',
    weatherRetry: '重试',
    weatherFeelsLike: '体感温度',
    weatherHumidity: '湿度',
    weatherWind: '风速',
    weatherWindUnit: 'km/h',
    weatherForecastTitle: '在线天气预报',
    weatherTodayLabel: '今天',
    weatherTomorrowLabel: '明天',
    weatherMyLocationBtn: '我的位置',
    weatherSearchPlaceholder: '搜索城市（例如：杜尚别、北京）...',
    weatherQuickCitiesLabel: '热门城市',
    weatherGeoDenied: '无法获取定位权限，请手动选择城市。',
    weatherSearchEmpty: '未找到该城市。',
    weatherUpdatedNow: '在线',
    birthdayLabel: '出生日期',
    birthdaysTitle: '生日提醒',
    birthdaysSubtitle: '一键为好友送上生日祝福。',
    birthdaysTodaySection: '今天过生日',
    birthdaysUpcomingSection: '未来 30 天',
    birthdaysAllSavedSection: '所有已保存日期',
    birthdaysEmptyToday: '今天没有联系人过生日。',
    birthdaysEmptyUpcoming: '未来 30 天内暂无联系人生日。',
    birthdaysMyBirthdayTitle: '我的生日',
    birthdaysMyBirthdayHint: '设置您的生日，方便好友为您送上祝福。',
    birthdaysHappyOwnBanner: '祝您生日快乐！愿每一天都充满温暖与幸福！',
    birthdaysTodayBannerPrefix: '今天过生日：',
    birthdaysCongratulateAction: '送祝福',
    birthdaysComposeTitle: '发送生日祝福',
    birthdaysTemplateLabel: '祝福模板',
    birthdaysTemplate1: '{name}，祝您生日快乐！祝您身体健康、幸福美满、心想事成！',
    birthdaysTemplate2: '祝 {name} 生日快乐！愿您的每一天都充满阳光、欢笑与温馨！',
    birthdaysTemplate3: '生日快乐，{name}！祝您事业顺利、阖家幸福、天天开心！',
    birthdaysCustomPlaceholder: '输入您的自定义祝福语...',
    birthdaysIncludeStickerLabel: '附带庆祝贴纸',
    birthdaysSendGreetingButton: '发送祝福',
    birthdaysGreetingSentNotice: '生日祝福已发送！',
    birthdaysAddLocalTitle: '记录联系人生日',
    birthdaysSelectContactPlaceholder: '选择联系人...',
    birthdaysSaveLocalButton: '保存日期',
    birthdaysRemoveLocalAction: '移除',
    birthdaysTurnsAge: '满 {age} 岁',
    birthdaysInDays: '{days} 天后',
    birthdaysTodayBadge: '今天',
    birthdaysTomorrowBadge: '明天',
    birthdaysSavedNotice: '出生日期已保存',
    weatherPickCityLabel: '城市',
    birthdaysAppCongratsTitle: '{name}，祝您生日快乐！',
    birthdaysAppCongratsBody: 'Taj Chat 衷心祝您生日快乐！愿您身体健康、幸福温暖、每天都充满好心情！',
    birthdaysAppCongratsThanks: '谢谢！',
    birthdaysTodayFriendShort: '今天过生日！',
    soundTones: {
      taj: '帕米尔',
      pulse: '脉冲',
      chime: '清脆铃声',
      soft: '轻柔',
      melody: '旋律',
    },
    emojiCategories: {
      recent: '最近使用',
      digits: '数字与符号',
      smileys: '笑脸与人物',
      gestures: '手势',
      hearts: '爱心',
      animals: '动物',
      food: '美食',
      travel: '旅行',
      objects: '物品',
    },
    errors: {
      INVALID_USERNAME: '用户名须为 3–24 个字符，仅限英文字母、数字或下划线 _。',
      INVALID_DISPLAY_NAME: '请输入您的昵称（1–60 个字符）。',
      INVALID_BIRTHDAY: '请输入有效的出生日期。',
      OFFER_REQUIRED: '请勾选同意公开要约和隐私政策后再继续。',
      INVALID_PHONE: '请输入有效的手机号码（9 至 15 位数字，例如 +992 900 00 00 00）。',
      PHONE_TAKEN: '该手机号码已被注册。',
      INVALID_PASSWORD: '密码至少需要 6 个字符。',
      INVALID_CURRENT_PASSWORD: '当前密码不正确。',
      PASSWORDS_MISMATCH: '两次输入的密码不一致。',
      INVALID_CODE: '短信验证码错误。',
      CODE_EXPIRED: '验证码已过期（5 分钟），请重新获取。',
      CODE_INVALIDATED: '验证失败次数过多（5 次），请重新获取验证码。',
      CODE_NOT_FOUND: '请先获取短信验证码。',
      COOLDOWN_ACTIVE: '操作太频繁，请稍后再重新获取验证码。',
      RATE_LIMIT_EXCEEDED: '操作过于频繁，请稍后再试。',
      RATE_LIMITED_LOGIN: '登录失败次数过多，请稍后再试。',
      RESET_SESSION_EXPIRED: '密码重置会话已过期，请重新开始。',
      USERNAME_TAKEN: '该用户名已被占用。',
      INVALID_CREDENTIALS: '用户名、手机号或密码不正确。',
      MISSING_CREDENTIALS: '请输入用户名或手机号以及密码。',
      SMS_DELIVERY_FAILED: '验证码发送失败，请检查网关配置或稍后重试。',
      NETWORK_ERROR: '无法连接到服务器。',
      GENERIC: '发生错误，请稍后重试。',
    },
  },
};
