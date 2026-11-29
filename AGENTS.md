# Igloo development guide

Read this file first for each task. If it is already in the current context, use that copy. Check for instructions nearer the files you edit.

## Architecture map

Igloo is a React Native and Expo app with TypeScript. `App.tsx` mounts the providers, routes first-run onboarding, and switches tabs through `src/ui/BottomNav.tsx`.

| Tab | Route | Start here |
| --- | --- | --- |
| Today | `home` | `HomeScreen` in `App.tsx`; goals and focus progress in `src/components/TodayGoals.tsx` |
| My Igloo | `igloo` | `src/components/CustomizableHome.tsx`; room layout and lighting in `src/home/`, furniture in `src/furniture/` |
| Study Together / Friends | `friends` | `FriendsScreen` in `App.tsx`; room selection in `src/components/StudyRoomSelector.tsx`, room data in `src/scenes/studyRooms.ts` |
| You | `profile` | `src/profile/StudyProfileScreen.tsx` owns Activity / Collection tabs; `ProfileSettings.tsx` owns preferences; annual study heatmap in `ContributionCalendar.tsx`, verified activity in `contributions.ts` |

- **My Igloo worlds:** `src/home/StudyRoomPicker.tsx` owns room previews and selection. `src/home/StudyWorld.tsx` renders the six alternate environments using placements from `studyWorlds.ts`. The original Snowy Igloo is rendered in `CustomizableHome.tsx`. Room selection, unlocks, and separate layouts live in `src/home/state.ts`.
- **Shared state:** `src/state/PomodoroContext.tsx` exposes the timer, completed sessions, goals, rewards, and equipment. See `timer.ts` and `dailyGoals.ts` beside it. `src/onboarding/ProfileProvider.tsx` owns the saved profile and companion name. Reuse these sources and preserve existing saved data.
- **Onboarding:** `src/onboarding/OnboardingIntroduction.tsx` adds three optional intro screens before the existing flow, wired through `App.tsx`; `introduction.ts` stores their progress separately under `igloo.introduction.v1`. Completing/skipping the intro opens the existing welcome without completing or changing the original onboarding. `src/onboarding/OnboardingFlow.tsx` coordinates existing steps, events, and completion. `profile.ts` defines steps, defaults, and restoration. `StoryArt.tsx` renders story scenes and clips; the two-tap egg reveal shares resting bounds with `scripts/build-egg-hatch.cjs`. `OriginalStoryBeats.tsx` handles discovery and building, and `Preferences.tsx` contains setup controls. `FirstStudyDay.tsx` handles the follow-up.
- **Pip animation:** The original plush sofa Pip is canonical. `src/character/Pip.tsx` and `pipAnimation.ts` reuse the compact seated sofa cels for room/study scenes and greetings. `src/character/FrontPip.tsx` shares front-facing painted poses and tap reactions across onboarding, You, and the default wardrobe preview; `src/onboarding/pipFrontAnimation.ts` builds their Lottie tracks and preserves authored story props/timing. Walking and upright/stand-up performances are intentionally disabled; legacy `walk` / `standing` inputs resolve to a relaxed seated pose. `RoomCharacterOverlay.tsx` places Pip directly in his chair. `SeatedPipReactions.tsx` and `StudyTogetherLottieCharacters.tsx` preserve the original study Lotties. `reactions/pipReactions.ts` schedules quiet focus reactions and varied room gestures; `PipReactionsProvider.tsx` cycles tap reactions, and `pipConfetti.ts` supplies the brief celebration burst. `scripts/build-pip-scenes.cjs` removes locomotion from story/break scenes and starts coffee at the seated sip. Runtime derivatives live in `assets/animations/pip-original/`. Preserve identity, teal scarf, saved equipment, reduced motion and visibility through `src/home/useHomeMotion.ts`.
- **Wardrobe:** `src/wardrobe/PipWardrobeScreen.tsx` is a secondary route. Reuse the catalog, pose anchors, and fitting code in `src/wardrobe/` so preview and equipped appearances agree. `fitFront` in `lottieEquipment.ts` and `frontAnchors` in `poseAnchors.ts` fit accessories to the front view; Sitting/Studying retain the original working poses. `appearance.ts` suppresses retired headphones/armor and resolves old knight skins to the helmet; `state.ts` preserves ownership and migrates saved looks. `Pip.tsx`, `StandingPip.tsx`, and room renderers use the shared saved wardrobe by default; guests may pass an explicit empty outfit. Only fitted, available products appear in the shop; gift cards show accessory cutouts. Do not substitute concept character illustrations in try-ons. Preserve purchases and unlocks.
- **App backgrounds:** `src/ui/AppBackdrop.tsx` renders the shared icy-blue/cream water-light background behind app screens in `App.tsx`. Keep it outside illustrated room scenes; it respects reduced motion and app visibility.
- **Shared UI:** `src/theme.ts` defines Warm Nordic colors, typography, spacing, radii, metrics, and motion. Reuse `src/ui/Controls.tsx`, `Overlay.tsx`, and `BottomNav.tsx` for common UI.

## Development workflow

Follow [`docs/CODEX_WORKFLOW.md`](docs/CODEX_WORKFLOW.md) for task execution, verification, and handoff.

Use `npm run typecheck` for TypeScript, `node --test <relevant-test-file>` for focused tests, `npm run web` for browser checks, and `npm run build:web` when export needs verification.

Update the architecture map when entry points, state ownership, or rendering paths change.
