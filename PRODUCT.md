# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Stack

Expo (React Native, TypeScript), Expo Router, TanStack Query, pnpm monorepo (`apps/mobile`, `packages/shared`). StyleSheet with a typed token file; Reanimated and Gesture Handler. Frontend runs on a typed mock API layer until the NestJS backend exists. iOS is optional for the demo; Android first.

## Users

Verified college students, club leads, and college admins on one campus. Students browse, post, like, comment, follow clubs, and RSVP. Club leads add event creation (admin-approved). Admins approve roles, moderate, suspend, and post official notices. Used on a phone between classes, often one-handed and in bright indoor or outdoor light.

## Product Purpose

A college-only social app that gathers campus events, notices, and posts in one place, because today they are scattered across WhatsApp groups, notice boards, and email, and students miss them. Success: a student signs up with a college email and OTP, RSVPs to a club event, and adds it to their calendar.

## Positioning

Closed to one verified campus and built around events and official notices. General social apps are noisy and off-topic, and a generic social app cannot restrict itself to one college's clubs, departments, and admins.

## Operating Context

Feed from followed clubs and people; posts with text, one optional image, a category, likes, comments; events with capacity-limited RSVP, attendee list, add to calendar; keyword search; in-app notifications; reports and admin moderation; role requests with admin approval.

## Capabilities and Constraints

MVP only. Deferred: push notifications, professor role, nested replies, full-text search, email digests, admin web dashboard. Comments are flat. One image per post. Name "SocialBee" is a placeholder; a store-name clash with a scheduling tool is unresolved ("SocialBee Campus" is the fallback).

## Brand Commitments

User-stated direction: calm and editorial, in the spirit of Threads, Partiful and Luma. Whitespace, one warm accent that is not amber or honey, tight type, hairline borders, almost no shadows, light and dark. Must not look AI-generated or generic. Stays light, not heavy.

## Evidence on Hand

No logo, photos, real campus data, or real students. All names, clubs, events and posts are synthetic demo content and must be replaced.

## Product Principles

- Events and notices come first; social features serve them.
- One campus, so show people and clubs by name and department, not as anonymous handles.
- Official admin notices are clearly distinguishable from peer posts.
- Light on chrome: content carries the screen.
- Every empty, full, and failed state offers a next step.

## Accessibility & Inclusion

Not specified beyond platform norms: 48dp touch targets, 4.5:1 text contrast, font scaling, dark theme, system Back.
