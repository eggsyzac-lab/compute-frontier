# Social desk and developer conferences · Advanced 4.4

All posts, events, customers and creator deals are simulated on your device. Nothing gets uploaded. No social account, microphone or internet service is needed.

## Build a following

1. Open **Social desk** or tap **Desk** on the classic phone. **Company** uses your existing company profile on each platform. Switch to **CEO** for a personal profile with a single handle across seven channels and a separate audience on each one.
2. Choose a channel and tap **Create profile**. Use 2–22 letters, numbers or underscores. A company can reuse its own handle across platforms. The CEO needs a different handle. Edit your bio at any time.
3. Write a post in **Feed**. Pulse is for news, Frame requires a picture, Loop and Streamly use clips, Threadline is for discussion and Connect is for professional updates. Relay has three rooms. Share community projects in Showcase, handle service issues in Support and collect early feedback in Beta lab. Create a company Relay profile to start receiving developer posts every two game days.
4. Each identity can post once per platform per game day. Relay rooms share that limit. Resume time to see reach, likes and new followers. Likes and reposts are independent for each identity. Open the comment button to write a reply. Audience responses are based on keywords, current products and service conditions.
5. Filter by **Needs reply**. Responding to the first unanswered complaint of the day with a live model earns one trust point. A reply does not repair capacity. Check power, cooling and inference if people report lost service.
6. **Classic phone** retains messages, following, alerts, trends and channel settings on the six original apps. The same company posts and replies appear in both views.

## Delegate and measure

**Insights** compares follower counts. It also lists the last 20 desk results, including paid creator posts, CEO content, Relay, customer care and conference outcomes. These are views and new signups, not recurring revenue. Disabled subscription tiers receive no signups.

Hire a community manager, PR specialist or CMO through **Marketing team**. Enable auto replies under **Insights** to answer one unanswered Support or Beta lab post each day. Your team stops replying when no eligible employee remains. The existing Marketing screen handles scheduled campaigns on the original platforms.

In **Creators**, choose a paid partnership using a company profile and a live model. Each platform offers three creators. Offers change weekly and the company can commission one sponsored post every seven days across all channels. The confirmation shows the charge. Reach varies with trust, marketing skill and audience response. If inference is unavailable the campaign may fail to convert any users.

## Host a developer conference

1. Select **Conference**. Name the event and choose a trained model, a device line or a launched, active app. A previously unreleased model can make a real commercial debut at $5–100 per month. This replaces the live endpoint. A spotlight on an existing release leaves the endpoint unchanged.
2. Choose a venue, production, speaker, audience and lighting. A scientist must be on staff to speak as the research lead. A creator panel brings extra viewers. Marketing staff, followers, users and service quality also affect turnout.
3. A recorded demo is safer. A live demo costs $12,000 extra and hurts approval if uptime is below 97% or inference is unavailable. **Review event** shows the total. **Go live** charges the company and reserves the next 30 game days. Finish any open Boardroom broadcast first.
4. Watch for audience questions. Choose one follow-up on opening day or the next two game days. A Q&A earns three trust points. An encore reaches more people and earns two trust points at 98% uptime with working inference. A failed encore costs six trust points.
5. Review the opening approval, views and additional signups. A model debut also produces a separate model launch report. An app showcase can generate installations, with robot sales limited by inventory. A device showcase adds potential buyers for the seven sales days after opening. Keep inventory available. Potential demand is not guaranteed sales.
6. Reopen **Conference** to see the latest result. After 30 days, **Last broadcast** reopens the previous report from the planning screen.

## Saves and testing

The extension is optional in old saves. Loading a company preserves existing channels, posts and followers. A separate journal stores CEO and Relay profiles, up to 42 additional posts, 10 comments per post, 80 recent likes and 80 recent reposts for the CEO, 20 result entries and the latest event. Company threads accept CEO replies. Older clients may not recognize that reply type. Keep an exported backup before upgrading.

Run `npx vitest run src/network src/social src/marketing src/saves.test.ts`. Coverage includes legacy feeds, separate identities, save round trips, malformed data, campaign payments, launch pricing, daily audience settlement, event access and cooldowns.
