(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const $ = (s, el = document) => el.querySelector(s);
    const $$ = (s, el = document) => [...el.querySelectorAll(s)];
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));

    /* ---------- Name types itself ---------- */
    const typed = $$(".typed");
    const caret = $(".caret");
    const typeName = async () => {
        if (reduce) { typed.forEach((t) => (t.textContent = t.dataset.type)); return; }
        // caret starts on line 1
        typed[0].after(caret);
        await wait(650);
        for (const t of typed) {
            t.after(caret);
            caret.classList.add("typing");
            for (const ch of t.dataset.type) {
                t.textContent += ch;
                // human rhythm: a little slower after spaces, small random jitter
                await wait(ch === " " ? 170 : 70 + Math.random() * 70);
            }
            caret.classList.remove("typing");
            if (t !== typed[typed.length - 1]) await wait(320);
        }
    };
    typeName();

    /* ---------- Menu (phones) ---------- */
    const nav = $("#nav");
    const toggle = $("#navToggle");
    const menu = $("#menu");
    const setMenu = (open) => {
        if (open) menu.hidden = false;
        requestAnimationFrame(() => menu.classList.toggle("open", open));
        nav.classList.toggle("menu-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.textContent = open ? "Close" : "Menu";
        document.body.style.overflow = open ? "hidden" : "";
        if (!open) setTimeout(() => { if (!menu.classList.contains("open")) menu.hidden = true; }, 800);
    };
    toggle.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("open")) setMenu(false); });

    /* ---------- Active section underline ---------- */
    const navAnchors = $$(".nav-links a");
    const sectionObs = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
            if (!e.isIntersecting) return;
            navAnchors.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === "#" + e.target.id));
        });
    }, { rootMargin: "-45% 0px -50% 0px" });
    navAnchors.map((a) => $(a.getAttribute("href"))).filter(Boolean).forEach((s) => sectionObs.observe(s));

    /* ---------- Reveals ---------- */
    const revealObs = new IntersectionObserver((entries) => {
        entries.filter((e) => e.isIntersecting).forEach((e, n) => {
            e.target.style.setProperty("--d", `${n * 70}ms`);
            e.target.classList.add("in");
            revealObs.unobserve(e.target);
        });
    }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
    $$(".reveal, .feature").forEach((el) => revealObs.observe(el));
    setTimeout(() => $$(".reveal:not(.in), .feature:not(.in)").forEach((el) => {
        if (el.getBoundingClientRect().top < innerHeight) el.classList.add("in");
    }), 2000);

    /* ---------- Count-up numbers ---------- */
    const fmt = (n) => n.toLocaleString("en-US");
    const countObs = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
            if (!e.isIntersecting) return;
            const el = e.target;
            countObs.unobserve(el);
            const to = +el.dataset.to, suffix = el.dataset.suffix || "", t0 = performance.now();
            const tick = (t) => {
                const p = clamp((t - t0) / 1400, 0, 1);
                el.textContent = fmt(Math.round(to * (p === 1 ? 1 : 1 - Math.pow(2, -10 * p)))) + suffix;
                if (p < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        });
    }, { threshold: 0.6 });
    if (!reduce) $$(".count").forEach((el) => {
        if (el.getBoundingClientRect().top > innerHeight) { el.textContent = "0" + (el.dataset.suffix || ""); countObs.observe(el); }
    });

    /* ---------- Pointer effects (desktop) ---------- */
    const stage = $("#stage");
    if (finePointer && !reduce) {
        // Stage: light follows the cursor, layers shift at different depths
        const light = $(".stage-light");
        let lx = innerWidth * 0.6, ly = innerHeight * 0.45, tlx = lx, tly = ly, px = 0, py = 0, tpx = 0, tpy = 0;
        stage.addEventListener("pointermove", (e) => {
            const r = stage.getBoundingClientRect();
            tlx = e.clientX - r.left; tly = e.clientY - r.top;
            tpx = (tlx / r.width - 0.5) * 2; tpy = (tly / r.height - 0.5) * 2;
        });
        stage.addEventListener("pointerleave", () => { tpx = 0; tpy = 0; });
        const loop = () => {
            lx += (tlx - lx) * 0.06; ly += (tly - ly) * 0.06;
            px += (tpx - px) * 0.08; py += (tpy - py) * 0.08;
            light.style.setProperty("--lx", lx + "px");
            light.style.setProperty("--ly", ly + "px");
            stage.style.setProperty("--px", px.toFixed(4));
            stage.style.setProperty("--py", py.toFixed(4));
            requestAnimationFrame(loop);
        };
        loop();

        // Screenshots tilt toward the cursor
        $$(".shot").forEach((s) => {
            s.addEventListener("pointermove", (e) => {
                const r = s.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
                s.style.setProperty("--ry", (x * 6).toFixed(2) + "deg");
                s.style.setProperty("--rx", (-y * 5).toFixed(2) + "deg");
            });
            s.addEventListener("pointerleave", () => { s.style.setProperty("--rx", "0deg"); s.style.setProperty("--ry", "0deg"); });
        });

        // Magnetic buttons
        $$(".magnetic").forEach((m) => {
            m.addEventListener("pointermove", (e) => {
                const r = m.getBoundingClientRect();
                m.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
            });
            m.addEventListener("pointerleave", () => { m.style.transform = ""; });
        });
    }

    /* ---------- Scroll-driven ---------- */
    const bar = $(".progress span");
    const tl = $(".tl-line span");
    const timeline = $(".timeline");
    const jobs = $$(".job");
    const track = $(".marquee-track");
    let lastY = scrollY, mx = 0, speed = 1;

    const onFrame = () => {
        const y = scrollY, vh = innerHeight;
        const doc = document.documentElement.scrollHeight - vh;
        bar.style.setProperty("--p", doc > 0 ? (y / doc).toFixed(4) : 0);

        const dy = y - lastY;
        if (!menu.classList.contains("open")) {
            if (y > 400 && dy > 6) nav.classList.add("is-hidden");
            else if (dy < -6 || y < 400) nav.classList.remove("is-hidden");
        }

        const tr = timeline.getBoundingClientRect();
        tl.style.setProperty("--tl", reduce ? 1 : clamp((vh * 0.6 - tr.top) / tr.height, 0, 1).toFixed(4));
        jobs.forEach((j) => j.classList.toggle("lit", j.getBoundingClientRect().top < vh * 0.6));

        if (!reduce) {
            // Hero: on scroll the lines drift apart and she steps forward
            const sr = stage.getBoundingClientRect();
            if (sr.bottom > 0) stage.style.setProperty("--sp", clamp(-sr.top / sr.height, 0, 1).toFixed(4));

            // Marquee speeds up with scroll velocity
            speed += ((1 + Math.min(Math.abs(dy) * 0.25, 8)) - speed) * 0.08;
            mx -= 0.5 * speed;
            const half = track.scrollWidth / 2;
            if (-mx >= half) mx += half;
            track.style.transform = `translate3d(${mx}px,0,0)`;
        }

        lastY = y;
        requestAnimationFrame(onFrame);
    };
    requestAnimationFrame(onFrame);
})();
