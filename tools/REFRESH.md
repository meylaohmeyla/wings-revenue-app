# Refresh procedure (public report, app, GitHub copy)
Tracker artifact: https://claude.ai/artifact/RjJqRj1aJGXQiGB8J3WhoB (db: logs, drer, mgr, ota, settings, lh, daily)
Public view: https://claude.ai/artifact/Ws8sRprh9rrjebRp33eS4Q ; App: https://claude.ai/artifact/THRuT1dHBMHxCqtwqsS5p4
1. mkdir work && cd work; cp ../tools/build_view.py ../tools/index11.html .
2. ArtifactData list (limit 1000, out_dir live/) for collections logs, drer, mgr, ota, and settings doc refratings -> live/<collection>/*.json (one json per doc; live/settings/refratings.json). ALSO pull collection lh (live/lh) and the daily docs of the newest report date only: ArtifactData query collection daily where rep == <newest rep in logs> -> live/daily. The Demand & Close tab needs both; without them it shows 'Lighthouse data not loaded yet'.
3. python3 build_view.py "$(TZ=Asia/Kuala_Lumpur date +'%d %b %Y %H:%M')"  -> view2.html
4. cp view2.html wings_app.html; set <title> to "Wings Revenue App"
5. Rebuild repo index.html = old head (up to <body>) + view2 body + service-worker script + </body></html>; update README "Last published:"; commit, push main
6. Artifact publish: index11.html -> tracker url; view2.html -> public url; wings_app.html -> app url
Skip republish if no doc changed since last stamp.
