/* Outbound reading interest and website Amazon Attribution routing. An Amazon click is never a confirmed sale. */
(function () {
    'use strict';
    var editions = {
        B0HJBRHK89: { book: 'womb-of-shadows', format: 'kindle' },
        B0HJBP416M: { book: 'womb-of-shadows', format: 'paperback' },
        B0HJBM15NW: { book: 'womb-of-shadows', format: 'hardcover' },
        B0HJBS8TWX: { book: 'the-frequency', format: 'kindle' },
        B0HJBMNSQB: { book: 'the-frequency', format: 'paperback' },
        B0HJC25573: { book: 'the-frequency', format: 'hardcover' }
    };

    /* Verified Amazon Attribution tags for "Peter Neal Reader Website" (Display).
       Book One slots are left null until dedicated womb-website-sample tags are created
       in Amazon Attribution Console — never reuse X or TikTok tags here. */
    var websiteAttributionTags = {
        B0HJBRHK89: null, // TODO: paste maas_adg_... for womb-website-sample (Kindle)
        B0HJBP416M: null, // TODO: paste maas_adg_... for womb-website-sample-paperback
        B0HJBM15NW: null, // TODO: paste maas_adg_... for womb-website-sample-hardcover
        B0HJBS8TWX: 'maas_adg_F9F01D394EA8506BD37765C0448ECB5F_afap_abs',
        B0HJBMNSQB: 'maas_adg_78A0ACF3574F631920B4A6AD171662AF_afap_abs',
        B0HJC25573: 'maas_adg_E61DF5690831A8154C914506E66F4F64_afap_abs'
    };

    // Apply verified website Attribution tags on pages not managed by frequency-sample.js (preserve Gloss/TikTok routing on /the-frequency/).
    if (!document.getElementById('frequency-sample')) {
        document.querySelectorAll('a[href^="https://www.amazon.com/dp/"]').forEach(function (link) {
            var url;
            try { url = new URL(link.getAttribute('href'), window.location.href); }
            catch (_) { return; }
            if (url.searchParams.has('maas')) return;
            var match = url.pathname.match(/\/dp\/([A-Z0-9]{10})(?:\/|$)/i);
            var asin = match && match[1].toUpperCase();
            var tag = asin && websiteAttributionTags[asin];
            if (!tag) return;
            url.searchParams.set('maas', tag);
            url.searchParams.set('ref_', 'aa_maas');
            url.searchParams.set('tag', 'maas');
            link.setAttribute('href', url.toString());
        });
    }

    // Track outbound Amazon clicks in GA4.
    document.addEventListener('click', function (event) {
        var link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
        if (!link || typeof window.gtag !== 'function') return;
        var url;
        try { url = new URL(link.getAttribute('href'), window.location.href); }
        catch (_) { return; }
        if (!/^(www\.)?amazon\.com$/.test(url.hostname)) return;
        var match = url.pathname.match(/\/dp\/([A-Z0-9]{10})(?:\/|$)/i);
        var asin = match && match[1].toUpperCase();
        var edition = asin && editions[asin];
        if (!edition) return;
        var section = link.closest('section, nav, footer');
        var intent = link.getAttribute('data-intent') || (/sample/i.test(link.textContent) ? 'sample' : 'purchase');
        try {
            window.gtag('event', 'book_store_click', {
                book_id: edition.book,
                asin: asin,
                format: edition.format,
                intent: intent,
                placement: link.getAttribute('data-placement') || (section && section.id) || 'page',
                page_path: window.location.pathname,
                link_url: url.href,
                measurement_version: 'storefront-2026-12-04',
                transport_type: 'beacon'
            });
        } catch (_) { /* Analytics failure must not interrupt normal navigation. */ }
    });

    // Track Book One opening-sample start and completion exposure in GA4.
    var sampleRoot = document.getElementById('womb-opening-sample');
    var sampleEnd = document.getElementById('womb-opening-end');
    if (sampleRoot && window.IntersectionObserver && typeof window.gtag === 'function') {
        var params = new URLSearchParams(window.location.search);
        var sampleSource = params.get('utm_source') || 'website';
        var observeOnceAfter = function (el, threshold, delayMs, eventName) {
            if (!el) return;
            var visible = false;
            var timer;
            var observer = new IntersectionObserver(function (entries) {
                visible = entries[entries.length - 1].isIntersecting;
                clearTimeout(timer);
                if (visible && document.visibilityState === 'visible') {
                    timer = setTimeout(function () {
                        if (document.visibilityState !== 'visible') return;
                        observer.disconnect();
                        document.removeEventListener('visibilitychange', onVis);
                        try {
                            window.gtag('event', eventName, {
                                book_id: 'womb-of-shadows',
                                sample_id: 'quiet-fracture-opening',
                                sample_source: sampleSource,
                                page_path: window.location.pathname
                            });
                        } catch (_) {}
                    }, delayMs);
                }
            }, { threshold: threshold });
            var onVis = function () {
                if (document.visibilityState !== 'visible') clearTimeout(timer);
            };
            document.addEventListener('visibilitychange', onVis);
            observer.observe(el);
        };
        observeOnceAfter(sampleRoot, 0.1, 2000, 'book_sample_view');
        observeOnceAfter(sampleEnd, 0.5, 1000, 'book_sample_complete');
    }
}());
