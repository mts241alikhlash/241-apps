export { landingApi } from './api/landingApi'
export { useSchoolProfileStore } from './stores/schoolProfileStore'
export {
  ADMISSION_URL,
  DEFAULT_MEDIA_BASE,
  buildGravityPills,
  buildSocialUrl,
  formatIdentityAddress,
  normalizePublicHref,
  postPublicPath,
  resolveMediaUrl,
  resolveSlideImageUrl,
  safeActionUrl,
  safeWebsiteUrl,
} from './utils/publicLinks'
export { getFocusableElements, trapFocus } from './utils/focusTrap'
export {
  clampBodyToBounds,
  createInitialBodies,
  stepGravityBodies,
  type GravityBody,
  type GravityBox,
  type PhysicsStepOptions,
  type StageBounds,
  type StepResult,
} from './utils/gravityPhysics'
export { default as LandingHeader } from './components/LandingHeader.vue'
export { default as LandingSearchModal } from './components/LandingSearchModal.vue'
export { default as LandingMenuModal } from './components/LandingMenuModal.vue'
export { default as LandingHeroSection } from './components/LandingHeroSection.vue'
export { default as LandingGravityStage } from './components/LandingGravityStage.vue'
export { default as LandingMetricsBand } from './components/LandingMetricsBand.vue'
export { default as LandingProfileSection } from './components/LandingProfileSection.vue'
export { default as LandingCurriculumSection } from './components/LandingCurriculumSection.vue'
export { default as LandingPortalFeedSection } from './components/LandingPortalFeedSection.vue'
export { default as LandingContactSection } from './components/LandingContactSection.vue'
export { default as LandingCtaSection } from './components/LandingCtaSection.vue'
export { default as LandingFooter } from './components/LandingFooter.vue'
export * from './types'
