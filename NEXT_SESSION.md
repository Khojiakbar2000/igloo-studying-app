# Igloo continuation note

## Study widget design

`src/onboarding/StudyWidget.tsx` uses a new ImageGen illustration of Pip holding a glowing star lantern as the full card background (`assets/environments/onboarding/pip-star-lantern-widget.jpg`). FirstStudyDay uses real data. `?preview=study-widget` shows labeled sample data in development. Native installation remains unimplemented. Typecheck passed.

## Full phone onboarding redesign

User expanded the brief to all onboarding after asking for a phone-first app layout. The three added intro screens retain one column and a separate progress key. The original story now shares the intro palette, backdrop and buttons. Story moments use framed illustrated scenes and centered serif copy. Setup steps keep compact artwork, readable choices and fixed bottom actions. The first-study-day dialog has a clearer scrim and calmer copy. Existing beat order, hatch animation, saved profile data, reminders and completion logic remain intact.

60 focused onboarding/state tests and typecheck passed. Chrome showed the daily focus target screen at phone width while the user proceeded through the preview. Native simulator unavailable. Preview http://localhost:8082/?preview=onboarding. Web export path: `/private/tmp/igloo-full-story-export`.

## Preserve prior work

Helmet-only wardrobe (legacy `knight-set`), retired headphones/armor hidden while ownership retained. Shared saved outfits feed Pip and room views; 73 prior tests passed. Cranberry scarf was equipped during prior room-persistence QA. Front Pip reactions, original sofa Pip, disabled walking/upright, authored egg/hatch timing, saved purchases/layouts, shared chrome and compact You/streaks remain intact. Separate Rive lab in `experiments/pip-rive-lab/` stays isolated. Work uncommitted; `.agents/` and `.codex/` stay uncommitted.
