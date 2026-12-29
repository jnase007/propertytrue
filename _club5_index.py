from pathlib import Path

p = Path("index.html")
t = p.read_text()

t = t.replace("styles.css?v=premium-atmos-4", "styles.css?v=private-club-5")
t = t.replace("site.js?v=premium-atmos-4", "site.js?v=private-club-5")

start = t.find("  <main>")
end = t.find("  </main>")
if start < 0 or end < 0:
    raise SystemExit("main not found")

new_main = r'''  <main>
    <section class="hero hero-simple hero-club">
      <div class="hero-stage" aria-hidden="true">
        <video
          class="hero-media hero-video"
          autoplay
          muted
          loop
          playsinline
          preload="metadata"
          poster="/assets/hero-storage.jpg"
        >
          <source src="/assets/hero-storage.mp4" type="video/mp4" />
        </video>
        <img class="hero-media hero-fallback" src="/assets/hero-storage.jpg" alt="" />
      </div>
      <div class="bg-type bg-type-hero" aria-hidden="true"></div>
      <div class="hero-inner">
        <div class="hero-club-grid">
          <div class="hero-simple-copy reveal">
            <div class="eyebrow"><span class="eyebrow-dot"></span> Private Capital · By Invitation</div>
            <h1>
              <span class="hero-line">Precision capital.</span>
              <span class="hero-line"><em>Private relationships.</em></span>
              <span class="hero-line">Enduring real assets.</span>
            </h1>
            <p class="lead">A private real estate capital brand for operators and investors — direct relationships, not a public marketplace.</p>
            <div class="hero-actions">
              <a class="btn btn-gold" href="/truestorage-menifee.html">Enter TrueStorage</a>
              <a class="btn btn-ghost-light" href="/track-record.html">View Marks</a>
            </div>
          </div>
          <aside class="hero-side-card reveal reveal-delay-1">
            <div class="kicker">Live chapter</div>
            <h3>TrueStorage Menifee</h3>
            <p>First self-storage co-invest mark under TrueStorage — land posture, modern-industrial design, private process.</p>
            <div class="hero-side-meta">
              <div>
                <div class="stat-label">Market</div>
                <div class="stat-value">Menifee / IE</div>
              </div>
              <div>
                <div class="stat-label">Program</div>
                <div class="stat-value">~10k sq ft</div>
              </div>
              <div>
                <div class="stat-label">Strategy</div>
                <div class="stat-value">Land · Ground-up</div>
              </div>
              <div>
                <div class="stat-label">Access</div>
                <div class="stat-value">By invitation</div>
              </div>
            </div>
            <a class="btn btn-gold" href="/truestorage-menifee.html" style="width:100%;justify-content:center;">Open deal room →</a>
          </aside>
        </div>
      </div>
    </section>

    <div class="marquee-band" aria-hidden="true">
      <div class="marquee-track">
        <span>Principal capital</span><span>By invitation</span><span>Direct relationships</span><span>TrueStorage Menifee</span><span>Partnered marks</span><span>No marketplace theater</span><span>Private process</span><span>Operator-aware</span>
        <span>Principal capital</span><span>By invitation</span><span>Direct relationships</span><span>TrueStorage Menifee</span><span>Partnered marks</span><span>No marketplace theater</span><span>Private process</span><span>Operator-aware</span>
      </div>
    </div>

    <div class="container signal-strip reveal">
      <div class="signal-strip-inner">
        <div class="signal-item">
          <div class="stat-label">Posture</div>
          <div class="stat-value">Principal capital</div>
        </div>
        <div class="signal-item">
          <div class="stat-label">Access</div>
          <div class="stat-value">By invitation</div>
        </div>
        <div class="signal-item">
          <div class="stat-label">Active plan</div>
          <div class="stat-value">TrueStorage</div>
        </div>
        <div class="signal-item">
          <div class="stat-label">Process</div>
          <div class="stat-value">Direct · private</div>
        </div>
      </div>
    </div>

    <section class="section section-soft has-bg-type">
      <div class="bg-type bg-type-soft" aria-hidden="true"></div>
      <div class="container">
        <div class="section-head reveal">
          <div class="kicker">Enter the room</div>
          <h2>Four doors. One private standard.</h2>
          <p>Whether you invest, operate, or want the principal behind the brand — pick a lane and go deeper.</p>
        </div>
        <div class="bento">
          <a class="card card-link path-card bento-feature reveal" href="/truestorage-menifee.html">
            <div class="card-num">01 · Live</div>
            <h3>TrueStorage Menifee</h3>
            <p>First self-storage co-invest chapter: land + ~10,000 sq ft ground-up — named concept, design language, private process.</p>
            <div class="card-cta">Open the deal room →</div>
          </a>
          <a class="card card-link path-card bento-wide reveal reveal-delay-1" href="/track-record.html">
            <div class="card-num">02</div>
            <h3>Track Record</h3>
            <p>Capital raised and partnership marks with operator-sponsors — stated precisely, without marketplace theater.</p>
            <div class="card-cta">View marks →</div>
          </a>
          <a class="card card-link path-card bento-wide reveal reveal-delay-2" href="/ie-self-storage-market-report.html">
            <div class="card-num">03</div>
            <h3>IE Market Brief</h3>
            <p>Educational Inland Empire self-storage brief — growth, metro signals, site-selection frame, private follow-up.</p>
            <div class="card-cta">Read brief →</div>
          </a>
          <a class="card card-link path-card bento-wide reveal reveal-delay-3" href="/access.html">
            <div class="card-num">04</div>
            <h3>Private Access</h3>
            <p>Share context for a direct conversation. If there is mutual fit, you hear back personally.</p>
            <div class="card-cta">Request access →</div>
          </a>
          <a class="card card-link path-card bento-wide reveal" href="/about.html">
            <div class="card-num">05</div>
            <h3>The Principal</h3>
            <p>Justin Nassie — operator-aware capital, precise language, private process.</p>
            <div class="card-cta">About Justin →</div>
          </a>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container split">
        <div class="reveal">
          <div class="portrait-frame">
            <picture>
              <source srcset="/assets/justin-nassie.webp?v=blazer-1" type="image/webp" />
              <img src="/assets/justin-nassie.jpg?v=blazer-1" alt="Justin Nassie, Principal of Property True" width="1200" height="1500" />
            </picture>
            <div class="body">
              <div class="kicker">Principal</div>
              <h3>Justin Nassie</h3>
              <p>Active commercial real estate investor since 2007 — including office properties he owns. Helped raise capital across ~$100M in deals for ~15 U.S. syndicators over the past six years, with partnered outcomes historically spanning an approximate 8–30% IRR range (deal-dependent; not a guarantee). Sperry Van Ness portfolio marketing (~$100M), private equity finance background, and founder of Brandastic.</p>
              <div class="hero-actions" style="margin-top:1.1rem;">
                <a class="btn btn-outline" href="/about.html">About Justin</a>
                <a class="btn btn-gold" href="/access.html">Contact Us</a>
              </div>
            </div>
          </div>
        </div>
        <div class="reveal reveal-delay-1">
          <div class="kicker">The Standard</div>
          <h2 style="font-size:clamp(2.1rem,4vw,3.15rem);line-height:1.04;letter-spacing:-0.02em;">Operator-aware capital.<br /><em style="font-style:italic;color:var(--gold-deep);">Principal standards.</em></h2>
          <div class="divider-gold"></div>
          <p class="lead" style="margin-top:0;">Direct relationships. Honest track-record language. Private process. No marketplace theater.</p>
          <div class="principle-stack" style="margin-top:1.4rem;">
            <article class="card"><div class="card-num">01</div><div><h3>Direct Capital</h3><p>Investors are known, not scraped. Activity is measured through real conversations.</p></div></article>
            <article class="card"><div class="card-num">02</div><div><h3>Defined Roles</h3><p>Partnership design with specialist operators — not sole-sponsor theater.</p></div></article>
            <article class="card"><div class="card-num">03</div><div><h3>Honest Marks</h3><p>Partnered experience is stated as partnered experience. Precise language only.</p></div></article>
            <article class="card"><div class="card-num">04</div><div><h3>Private Process</h3><p>Opportunities move through private rooms and direct dialogue.</p></div></article>
          </div>
          <div class="hero-actions" style="margin-top:1.3rem;">
            <a class="btn btn-outline" href="/approach.html">Explore Approach</a>
          </div>
        </div>
      </div>
    </section>

    <section class="section section-soft has-bg-type">
      <div class="bg-type bg-type-soft" aria-hidden="true"></div>
      <div class="container marks-rail-wrap">
        <div class="marks-rail-head reveal">
          <div>
            <div class="kicker">Track Record</div>
            <h2 style="font-size:clamp(2.1rem,4vw,3.15rem);margin:0.35rem 0 0;letter-spacing:-0.03em;">Partnered marks.<br />Precisely stated.</h2>
          </div>
          <a class="btn btn-outline" href="/track-record.html">Full track record →</a>
        </div>
        <div class="marks-rail">
          <a class="media-card is-link reveal" href="/track-record.html">
            <img src="/assets/westminster-square.jpg" alt="Westminster Square townhouse community exterior in Westminster, Orange County" />
            <div class="mark-ribbon"><span class="pill">Closed Mark</span></div>
            <div class="body">
              <div class="kicker">Back Bay Investment Group</div>
              <h3>Westminster Square</h3>
              <p>~64-unit for-sale townhouse entitlement partnership in Westminster, OC.</p>
              <div class="deal-meta">
                <div><div class="stat-label">Market</div><div class="stat-value">Westminster · OC</div></div>
                <div><div class="stat-label">Role</div><div class="stat-value">Capital Raise · Partner</div></div>
              </div>
            </div>
          </a>
          <a class="media-card is-link reveal" href="/track-record.html">
            <img src="/assets/liva-apartments.jpg" alt="Liva Apartments multifamily complex exterior photograph" />
            <div class="mark-ribbon"><span class="pill">Closed Mark</span></div>
            <div class="body">
              <div class="kicker">Clear Mountain Properties</div>
              <h3>Liva Apartments</h3>
              <p>Ground-up multifamily development in Travelers Rest, South Carolina.</p>
              <div class="deal-meta">
                <div><div class="stat-label">Market</div><div class="stat-value">Travelers Rest · SC</div></div>
                <div><div class="stat-label">Role</div><div class="stat-value">Capital Raise · Partner</div></div>
              </div>
            </div>
          </a>
          <a class="media-card is-link reveal" href="/track-record.html">
            <img src="/assets/hyland-plaza.jpg" alt="Hyland Plaza office building exterior at 3525 Hyland Ave, Costa Mesa" />
            <div class="mark-ribbon"><span class="pill">Closed Mark</span></div>
            <div class="body">
              <div class="kicker">Principal Ownership · Office</div>
              <h3>Hyland Plaza</h3>
              <p>Office asset owned by Justin Nassie in Costa Mesa, Orange County.</p>
              <div class="deal-meta">
                <div><div class="stat-label">Market</div><div class="stat-value">Costa Mesa · OC</div></div>
                <div><div class="stat-label">Role</div><div class="stat-value">Owner / Principal</div></div>
              </div>
            </div>
          </a>
          <a class="media-card is-link reveal" href="/track-record.html">
            <img src="/assets/crossings.jpg" alt="Crossings multifamily apartment buildings in Murfreesboro, Tennessee" />
            <div class="mark-ribbon"><span class="pill pill-live"><span class="pill-dot"></span> Active</span></div>
            <div class="body">
              <div class="kicker">Sutera Properties</div>
              <h3>Crossings Portfolio</h3>
              <p>Value-add multifamily portfolio in Murfreesboro, TN (Nashville MSA).</p>
              <div class="deal-meta">
                <div><div class="stat-label">Market</div><div class="stat-value">Murfreesboro · TN</div></div>
                <div><div class="stat-label">Role</div><div class="stat-value">Capital Raise · Partner</div></div>
              </div>
            </div>
          </a>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="feature-night reveal">
          <div class="feature-night-grid">
            <div>
              <div class="kicker" style="color:#9ec0ff;">Active Plan · Co-Invest</div>
              <h2 style="font-size:clamp(2.1rem,4vw,3.2rem);line-height:1.02;letter-spacing:-0.03em;margin:0.4rem 0 0;color:#fff;">TrueStorage Menifee — land + ~10,000 sq ft.</h2>
              <div class="divider-gold"></div>
              <p class="lead" style="margin-top:0;">Named first chapter of TrueStorage: principal land posture, elevated modern-industrial design, and co-invest partnership design for Menifee / Inland Empire. Public details stay high-level. Full economics stay private.</p>
              <div class="deal-meta" style="margin:1.2rem 0 1.4rem;">
                <div><div class="stat-label">Project</div><div class="stat-value">TrueStorage Menifee</div></div>
                <div><div class="stat-label">Program</div><div class="stat-value">~10,000 sq ft</div></div>
                <div><div class="stat-label">Strategy</div><div class="stat-value">Land · Ground-Up</div></div>
                <div><div class="stat-label">Role</div><div class="stat-value">Principal · Co-Invest</div></div>
              </div>
              <div class="hero-actions">
                <a class="btn btn-gold" href="/truestorage-menifee.html">Enter Deal Room</a>
                <a class="btn btn-ghost-light" href="/truestorage-menifee-deck.html">Pitch Deck</a>
                <a class="btn btn-ghost-light" href="/thesis.html">Read Thesis</a>
              </div>
              <p class="fineprint" style="margin-top:1rem;color:rgba(255,255,255,0.45);">Planning overview only. Not an offer of securities. No public returns, equity targets, or invest button.</p>
            </div>
            <div>
              <a class="media-card is-link" href="/truestorage-menifee.html" style="display:block;">
                <img src="/assets/hero-storage.jpg" alt="TrueStorage Menifee self-storage concept exterior" />
                <div class="mark-ribbon"><span class="pill pill-live"><span class="pill-dot"></span> Planning</span></div>
                <div class="body">
                  <div class="kicker" style="color:#9ec0ff;">TrueStorage</div>
                  <h3>TrueStorage Menifee</h3>
                  <p>Design language, development path, and co-invest framing for a compact Inland Empire storage asset.</p>
                  <div class="card-cta">Open full plan →</div>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="cta-band reveal">
          <div>
            <div class="kicker">Private Access</div>
            <h2>Ready for a direct conversation?</h2>
            <p>Share a bit of context. If there is mutual fit, you will hear back directly. No public deal board. No marketplace browsing.</p>
          </div>
          <div>
            <a class="btn btn-gold" href="/access.html">Contact Us</a>
          </div>
        </div>
      </div>
    </section>
'''

t = t[:start] + new_main + t[end:]
p.write_text(t)
print("index rewritten ok", len(t))
