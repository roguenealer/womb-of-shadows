/* First-party reader events. All Amazon links continue working without JS or GA4. */
(function () {
    'use strict';
    const editions = {
        B0HJBRHK89: ['womb-of-shadows', 'kindle'],
        B0HJBP416M: ['womb-of-shadows', 'paperback'],
        B0HJBM15NW: ['womb-of-shadows', 'hardcover'],
        B0HJBS8TWX: ['the-frequency', 'kindle'],
        B0HJBMNSQB: ['the-frequency', 'paperback'],
        B0HJC25573: ['the-frequency', 'hardcover']
    };
    const website = {
        B0HJBRHK89: 'maas_adg_B9524CBB7520FDCA57A3A3270637D33A_afap_abs',
        B0HJBP416M: 'maas_adg_122546E3C11B93C8C95C79D30B43CA83_afap_abs',
        B0HJBM15NW: 'maas_adg_634C9B41B6BEF77B6EFA519F6AEE29EA_afap_abs',
        B0HJBS8TWX: 'maas_adg_F9F01D394EA8506BD37765C0448ECB5F_afap_abs',
        B0HJBMNSQB: 'maas_adg_78A0ACF3574F631920B4A6AD171662AF_afap_abs',
        B0HJC25573: 'maas_adg_E61DF5690831A8154C914506E66F4F64_afap_abs'
    };
    const dedicated = {
        B0HJBS8TWX: { // Kindle
            gloss: 'maas_adg_0F1218277A1881D703F244081353F690_afap_abs',
            'while-he-talked': 'maas_adg_E65FC4FF901AC405F854528A69BC2C4E_afap_abs',
            'his-sleeve': 'maas_adg_DA18E78EF44E62EB90BBE1A7C569089F_afap_abs',
            'two-sets-of-initials': 'maas_adg_5A2C37B45508D36794CF805792A37642_afap_abs'
        },
        B0HJBMNSQB: { // Paperback
            gloss: 'maas_adg_1F6D31988EAA08AED1722651D074AD0E_afap_abs',
            'while-he-talked': 'maas_adg_6196D9A1EFD80C98A01DF8326B83B5FC_afap_abs',
            'his-sleeve': 'maas_adg_9E40DF1712DF99A58C684FF94CC76FA7_afap_abs',
            'two-sets-of-initials': 'maas_adg_5EF04835AE09187FE8293FA6865E507C_afap_abs'
        },
        B0HJC25573: { // Hardcover
            gloss: 'maas_adg_DB78B384E741C70FF3C53F65EA741F78_afap_abs',
            'while-he-talked': 'maas_adg_74F230E40813592FAE32DD6EB636FFE5_afap_abs',
            'his-sleeve': 'maas_adg_753A938CFA55DCC314D3472CB398AA96_afap_abs',
            'two-sets-of-initials': 'maas_adg_A7D74453C06F6311A93748DA288CDEB5_afap_abs'
        }
    };
    const isSecond = !!document.getElementById('frequency-sample');
    const params = new URLSearchParams(location.search);
    function single(field) {
        const values = params.getAll('utm_' + field);
        return values.length === 1 ? values[0] : '';
    }
    const campaign = single('campaign');
    const content = single('content');
    const organic = single('source') === 'tiktok' && single('medium') === 'organic_social';
    const gloss = isSecond && single('source') === 'the-gloss-book-club';
    const legacy = organic && isSecond && campaign === 'frequency-excerpts'
        && ['while-he-talked', 'his-sleeve', 'two-sets-of-initials'].includes(content);
    const cards = isSecond ? ['several-seconds', 'passing-trolley']
        : ['one-branch', 'before-the-lift', 'experience-of-fathers', 'a-small-hard-noise', 'glass-birds'];
    const qr = organic && content === 'reading-card-qr' && cards.includes(campaign);
    const film = organic && !isSecond && content === 'film' && campaign === 'heel';
    const post = legacy ? content : (qr || film ? campaign : null);
    const context = {
        sample_source: post ? 'tiktok' : (gloss ? 'the-gloss-book-club' : 'website'),
        page_path: location.pathname,
        measurement_version: 'sample-2026-12-v2'
    };
    if (post) context.sample_post = post;

    // Never manufacture an ad group for a QR visit. Preserve already tagged links.
    document.querySelectorAll('a[href^="https://www.amazon.com/dp/"]').forEach(link => {
        const url = new URL(link.href);
        const match = url.pathname.match(/^\/dp\/([A-Z0-9]{10})\/?$/);
        if (!match || url.searchParams.has('maas') || url.searchParams.has('tag')) return;
        const asin = match[1];
        const key = legacy ? content : (gloss ? 'gloss' : null);
        const tag = (key && dedicated[asin] && dedicated[asin][key]) || website[asin];
        if (!tag) return;
        url.searchParams.set('maas', tag);
        url.searchParams.set('ref_', 'aa_maas');
        url.searchParams.set('tag', 'maas');
        link.href = url.href;
    });
    function track(event, fields) {
        if (typeof window.gtag !== 'function') return;
        try {
            window.gtag('event', event, Object.assign({}, context, fields));
        } catch (_) { /* A failed analytics call must not stop navigation. */ }
    }
    document.addEventListener('click', event => {
        const link = event.target && event.target.closest && event.target.closest('a[href]');
        if (!link) return;
        let url;
        try { url = new URL(link.href, location.href); } catch (_) { return; }
        if (!/^(www\.)?amazon\.com$/.test(url.hostname)) return;
        const found = url.pathname.match(/\/dp\/([A-Z0-9]{10})(?:\/|$)/i);
        const asin = found && found[1].toUpperCase();
        if (!asin || !editions[asin]) return;
        const section = link.closest('section, nav, footer');
        track('book_store_click', {
            book_id: editions[asin][0], asin: asin, format: editions[asin][1],
            intent: link.getAttribute('data-intent') || (/sample/i.test(link.textContent) ? 'sample' : 'purchase'),
            placement: link.getAttribute('data-placement') || (section && section.id) || 'page',
            link_url: url.href, transport_type: 'beacon'
        });
    });

    // Observe a bounded marker, since 10% of an entire chapter can exceed a phone screen.
    const first = document.querySelector(isSecond ? '#frequency-sample blockquote' : '#womb-opening-sample > p:first-of-type');
    const last = document.querySelector(isSecond ? '#frequency-sample blockquote > p:last-of-type' : '#womb-opening-end');
    if (!first || !window.IntersectionObserver || typeof window.gtag !== 'function') return;
    const sample = {
        book_id: isSecond ? 'the-frequency' : 'womb-of-shadows',
        sample_id: isSecond ? 'the-long-quiet-cleared' : 'quiet-fracture-opening'
    };
    function onceVisible(el, duration, report) {
        if (!el) return;
        let visible = false, timer, finished = false;
        function refresh() {
            clearTimeout(timer);
            if (finished || !visible || document.visibilityState !== 'visible') return;
            timer = setTimeout(() => {
                if (finished || !visible || document.visibilityState !== 'visible') return;
                finished = true;
                observer.disconnect();
                document.removeEventListener('visibilitychange', refresh);
                report();
            }, duration);
        }
        const observer = new IntersectionObserver(entries => {
            const entry = entries[entries.length - 1];
            visible = entry.isIntersecting && entry.intersectionRatio >= 0.5;
            refresh();
        }, {threshold: 0.5});
        document.addEventListener('visibilitychange', refresh);
        observer.observe(el);
    }
    onceVisible(first, 2000, () => {
        track('book_sample_view', sample);
        // The entire three-line exchange can already fit onscreen. Distinguish its
        // last-line exposure from the historical Book One completion proxy.
        onceVisible(last, 1000, () => track(isSecond ? 'book_sample_end_visible' : 'book_sample_complete', sample));
    });
}());
