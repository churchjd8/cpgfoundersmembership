# Routine: Work with Jeff application reply drafts

Schedule: every hour, 7 AM to 9 PM Pacific (cron `0 7-21 * * *`)

Paste everything below the line into a new Routine in the Claude desktop app.

How it works: every /apply submission hits `src/app/api/work-with-jeff/route.ts`, which emails joshua@teamchurch.co a "🔥 Work with Jeff Application: Name (Business) - Interest" notification from notifications@cpgfoundersgroup.com. Bots are dropped before that email goes out, and gibberish submissions arrive as "🚫 Likely spam application: ..." instead (see `src/lib/application-spam.ts`). This routine turns each real notification into a personal reply draft from Joshua that lays out the options and pricing (the site shows no price as of Dec 2026, so this email is the first place they see a number; VIP is only ever raised by Joshua on the call) and the intro call link. It never sends anything.

---

Turn new Work with Jeff applications into personal reply drafts from Joshua. Draft only. NEVER send an email.

Use the Superhuman connector for everything. Pass acting_email joshua@teamchurch.co on every call.

Steps:

1. Search joshua@teamchurch.co for emails from notifications@cpgfoundersgroup.com received in the last 3 days whose subject starts with "🔥 Work with Jeff Application". Ignore anything whose subject starts with "🚫 Likely spam".

2. Open each one and read: Name, Email, Business, Website, Revenue, Biggest challenge, What a breakthrough looks like in 90 days, How they heard about Jeff. (Older applications may also have an "Interested in" or "On $1,997/mo" line; ignore both.)

3. Skip an application when ANY of these is true:
   - It looks fake: random letter strings for the name, business or answers, a made-up website, or answers that say nothing. List it in the summary as "skipped, looks like spam" instead of drafting.
   - joshua@teamchurch.co already has a draft or a sent email to the applicant's email address in the last 30 days (any subject). They already heard from us or are mid-conversation.
   - The applicant's email is a teamchurch.co, cpgfoundersgroup.com or arkpartners.ai address, or joshuadeanchurch@gmail.com (internal test).

4. For each application left, create ONE new draft with create_or_update_draft:
   - acting_email: joshua@teamchurch.co
   - from: joshua@teamchurch.co
   - to: the applicant's email
   - type: new
   - subject: 🔥 Your application to work with Jeff Church ({Business})
   - Use the `body` field with simple HTML paragraphs (never the `instructions` field). Follow the template below.

   Body template:

   Hi {first name},

   Thanks for submitting your application. I'm Joshua, I work with Jeff Church over at CPG Founders Group.

   {Personal paragraph: 2 to 4 sentences. Reflect their specific challenge and 90-day breakthrough back in plain words, show you actually read it, and say why it's right in Jeff's wheelhouse. Use ONE relevant Jeff credential that matches their challenge: fundraising → "He's raised $275M+ across 40+ rounds"; scaling, retail or distribution → "He co-founded Suja Juice and scaled it to $100M in revenue in five years"; general or exits → "He's been founder/CEO eight times with five exits". Never invent facts about their business.}

   Here are the two ways founders work with Jeff 1:1:

   <b>Private Advisory.</b> Jeff in your corner while you execute. A kickoff strategy session, regular 1:1s with Jeff, email support between calls, plus Babu AI Pro, the MBA for CPG and all of Jeff's tools. It starts at $1,997 a month with a three-month start.

   <b>Strategy Session.</b> Ninety minutes with Jeff on one big decision, with the MBA for CPG included. It's $997 one time, and the full amount is credited toward advisory if you start within 30 days.

   More on how each one works is here:

   https://cpgfoundersgroup.com/work-with-jeff

   If one of these looks like the kind of support you're after, grab a time with me here:

   https://cal.arkpartners.ai/joshua/intro

   It's thirty minutes. We'll talk through {their main challenge in a few words} and what working with Jeff would look like for where you are. If it isn't a fit, I'll tell you that.

   Talk soon,

   Joshua

   Make both links clickable, with the full URL as the link text.

   Keep the options block word for word, prices included. Never mention VIP, a third tier, or any other price. Joshua raises other options himself on the call.

   Voice rules: casual but clear, short paragraphs, no em-dashes, no "honestly", sign off just "Joshua". Never call Joshua "Josh".

5. Do not send. Leave every draft in joshua@teamchurch.co Drafts for Joshua to review.

6. Finish with a short summary: who you drafted for (name, business, interest), and who you skipped and why. If there were no new applications, say "No new applications." and stop. Do not email the summary.
