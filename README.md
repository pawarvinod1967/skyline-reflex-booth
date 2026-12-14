# Skyline Reflex: Booth Arena (Cloud9 x JetBrains Hackathon 2026)
**Category 3: Event Mini Game** | **Bonus Prize: Best AI-Powered Workflow Story**

## Methodology Write-Up
Designed for live esports event booths where fans need an instant, zero-tutorial competitive drill under 45 seconds that works offline without venue Wi-Fi.
- **3 Booth Modes:** Flick Reflex, Strafe Tracker, and Clutch Split-Decision (with red penalty decoys).
- **Offline Local Leaderboard + Dual-Monitor Sync:** Persists scores in `localStorage`, exports CSV for booth staff, and broadcasts real-time updates to a second spectator monitor (`?display=leaderboard`) via `BroadcastChannel`.
- **Clean Booth Reset:** 1-click **Booth Reset** resets state immediately between players.

## JetBrains Tooling Explanation
Built and inspected in **JetBrains IDE** (`.idea/` project configuration committed at root) using JetBrains live preview and DOM diagnostics to verify cross-window `BroadcastChannel` leaderboard sync and HTML5 Canvas frame timing.

## Bonus Prize Case Study: Best AI-Powered Workflow Story
AI-assisted architecture and code iteration compressed scoping, procedural WebAudio synthesis, millisecond reaction telemetry, and offline dual-monitor sync into a zero-dependency web bundle ready for convention-center deployment.
