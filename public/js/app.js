/* ===========================================================================
   Tanvir Ahammad Emon — Editorial Photography Portfolio
   Dynamic Rendering, Lightbox, Filters, Scroll Spy & Client Booking System
   =========================================================================== */

(function () {
    'use strict';

    /* -------------------------------------------------------------------
     * Configuration
     * ------------------------------------------------------------------- */
    const API_URL = '/api/portfolio';
    const GALLERY_PAGE_SIZE = 6;

    const BOOKING_CONFIG = {
        contactEmail: 'tanviremon121@gmail.com',
        whatsappNumber: '', // Optional digits with country code (e.g. '8801XXXXXXXXX'); empty uses generic wa.me/?text=
        messengerUrl: 'https://m.me/tanviraemonofficial',
        messengerHandle: '@tanviraemonofficial',
    };

    const SERVICE_CATEGORY_MAP = {
        'Photography': [
            'Commercial / Brand',
            'Event Coverage',
            'Lifestyle / Portrait',
            'Documentary',
            'Corporate / Headshots',
            'Custom Project',
        ],
        'Cinematography': [
            'Commercial / Automotive',
            'Event Coverage',
            'Brand Story / Promo',
            'Documentary',
            'Lifestyle / Visual Reel',
            'Custom Project',
        ],
        'Photography + Cinematography (Full Coverage)': [
            'Commercial / Automotive',
            'Event Coverage',
            'Lifestyle / Portrait',
            'Documentary',
            'Brand Launch Campaign',
            'Custom Project',
        ],
    };

    const SERVICE_QUICK_MAP = [
        { match: /event/i, service: 'Photography', category: 'Event Coverage' },
        { match: /portrait/i, service: 'Photography', category: 'Lifestyle / Portrait' },
        { match: /commercial|brand/i, service: 'Photography', category: 'Commercial / Brand' },
        { match: /documentary/i, service: 'Photography', category: 'Documentary' },
    ];

    /* -------------------------------------------------------------------
     * DOM References
     * ------------------------------------------------------------------- */
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    const DOM = {
        header: $('#site-header'),
        heroLabel: $('#hero-label'),
        heroTagline: $('#hero-tagline'),
        filterBar: $('#filter-bar'),
        galleryCountStatus: $('#gallery-count-status'),
        galleryGrid: $('#gallery-grid'),
        galleryLoad: $('#gallery-loading'),
        aboutName: $('#about-name'),
        aboutBio: $('#about-bio'),
        aboutInitial: $('#about-initial'),
        authorPhoto: $('#author-photo'),
        heroPortrait: $('#hero-portrait'),
        statPhotos: $('#stat-photos'),
        statCategories: $('#stat-categories'),
        contactEmail: $('#contact-email-link'),
        socialLinks: $('#social-links'),
        footerYear: $('#footer-year'),
        footerAuthor: $('#footer-author'),
        lightbox: $('#lightbox-overlay'),
        lbImage: $('#lightbox-image'),
        lbCategory: $('#lightbox-category'),
        lbCounter: $('#lightbox-counter'),
        lbTitle: $('#lightbox-title'),
        lbDesc: $('#lightbox-desc'),
        lbClose: $('#lightbox-close'),
        lbPrev: $('#lightbox-prev'),
        lbNext: $('#lightbox-next'),
        mobileToggle: $('#mobile-menu-toggle'),
        navBackdrop: $('#nav-backdrop'),
        mainNav: $('#main-nav'),
        highlightsGrid: $('#highlights-grid'),
        awardsGrid: $('#awards-grid'),
        servicesGrid: $('#services-grid'),
        portfoliosContent: $('#portfolios-content'),
        clientsMarquee: $('#clients-marquee'),
        testimonialsShell: $('.testimonials-shell'),
        testimonialsCarousel: $('#testimonials-carousel'),
        testimonialsDots: $('#testimonials-dots'),
        testimonialPrev: $('#testimonial-prev'),
        testimonialNext: $('#testimonial-next'),
        loadMoreWrap: $('#gallery-load-more-wrap'),
        loadMoreBtn: $('#gallery-load-more-btn'),
        loadMoreCount: $('#load-more-count'),
        showLessBtn: $('#gallery-show-less-btn'),
    };

    /* -------------------------------------------------------------------
     * State
     * ------------------------------------------------------------------- */
    let portfolioData = null;
    let activeCategory = 'All';
    let lightboxIndex = -1;
    let filteredPhotos = [];
    let lastFocusedElement = null;
    let testimonialTimer = null;
    let activeTestimonial = 0;
    let galleryVisibleCount = GALLERY_PAGE_SIZE;

    const bookingState = {
        service: 'Photography',
        category: 'Commercial / Brand',
        customCategory: '',
        name: '',
        email: '',
        phone: '',
        date: '',
        dateFlexible: false,
        location: '',
        duration: 'Half Day (Up to 4 Hours)',
        tier: 'Standard — Extended Coverage & Edits',
        budgetNote: '',
        notes: '',
        refId: '',
    };

    /* -------------------------------------------------------------------
     * INIT
     * ------------------------------------------------------------------- */
    document.addEventListener('DOMContentLoaded', init);

    (function setupProgressBar() {
        const bar = document.createElement('div');
        bar.id = 'page-progress';
        document.body.appendChild(bar);

        let ticking = false;
        window.addEventListener('scroll', () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    const scrolled = window.scrollY;
                    const total = document.documentElement.scrollHeight - window.innerHeight;
                    const pct = total > 0 ? (scrolled / total) * 100 : 0;
                    bar.style.width = pct + '%';
                    ticking = false;
                });
                ticking = true;
            }
        }, { passive: true });
    })();

    function init() {
        setupHeader();
        setupMobileMenu();
        setupSmoothScroll();
        setupScrollSpy();
        updateFooterYear();
        initBookingSystem();
        fetchPortfolio();
    }

    /* -------------------------------------------------------------------
     * DATA FETCHING
     * ------------------------------------------------------------------- */
    async function fetchPortfolio() {
        showGallerySkeleton();

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);

        try {
            const response = await fetch(API_URL, { signal: controller.signal });
            clearTimeout(timeoutId);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            portfolioData = await response.json();
        } catch (err) {
            clearTimeout(timeoutId);
            const isTimeout = err.name === 'AbortError';
            console.error('[Portfolio] Failed to fetch data:', err);
            showError(isTimeout);
            return;
        }

        const sections = [
            ['renderSiteData', renderSiteData],
            ['renderHighlights', renderHighlights],
            ['renderFilters', renderFilters],
            ['renderGallery', () => renderGallery(false)],
            ['renderAwards', renderAwards],
            ['renderServices', renderServices],
            ['renderPortfolios', renderPortfolios],
            ['renderClients', renderClients],
            ['renderTestimonials', renderTestimonials],
            ['setupScrollAnimations', setupScrollAnimations],
            ['setupStatsCountUp', setupStatsCountUp],
        ];

        for (const [name, fn] of sections) {
            try {
                fn();
            } catch (err) {
                console.error(`[Portfolio] ${name}() failed:`, err);
            }
        }
    }

    function showGallerySkeleton() {
        if (!DOM.galleryGrid) return;
        DOM.galleryGrid.innerHTML = `
            <div class="gallery-skeleton">
                ${Array.from({ length: 6 }).map(() => '<div class="skeleton-card"></div>').join('')}
            </div>`;
    }

    /* -------------------------------------------------------------------
     * RENDER — Site Metadata
     * ------------------------------------------------------------------- */
    function renderSiteData() {
        const site = portfolioData.site || {};

        if (site.tagline && DOM.heroTagline) {
            DOM.heroTagline.textContent = site.tagline;
        }

        if (site.author && DOM.aboutName) {
            DOM.aboutName.textContent = site.author;
        }
        if (site.bio && DOM.aboutBio) {
            DOM.aboutBio.textContent = site.bio;
        }
        if (site.author && DOM.aboutInitial) {
            DOM.aboutInitial.textContent = site.author.charAt(0);
        }
        if (site.author_photo && DOM.authorPhoto) {
            DOM.authorPhoto.src = site.author_photo;
            DOM.authorPhoto.style.display = 'block';
            if (DOM.aboutInitial) {
                DOM.aboutInitial.style.display = 'none';
            }
        }
        if (site.author_photo && DOM.heroPortrait) {
            DOM.heroPortrait.src = site.author_photo;
        }
        if (site.author && DOM.heroPortrait) {
            DOM.heroPortrait.alt = site.author;
        }

        if (DOM.statPhotos && Array.isArray(portfolioData.photos)) {
            DOM.statPhotos.textContent = portfolioData.photos.length;
        }
        if (DOM.statCategories && Array.isArray(portfolioData.categories)) {
            const catCount = portfolioData.categories.filter((c) => c !== 'All').length;
            if (catCount > 0) DOM.statCategories.textContent = catCount;
        }

        if (site.contact_email) {
            BOOKING_CONFIG.contactEmail = site.contact_email;
            if (DOM.contactEmail) {
                DOM.contactEmail.href = 'mailto:' + site.contact_email;
                DOM.contactEmail.textContent = site.contact_email;
            }
            updateBookingSummary();
        }

        if (site.whatsapp) {
            BOOKING_CONFIG.whatsappNumber = String(site.whatsapp).replace(/\D/g, '');
            updateBookingSummary();
        }

        if (site.social && DOM.socialLinks) {
            DOM.socialLinks.innerHTML = '';

            const SVG_ICONS = {
                linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>',
                instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>',
                facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z"/></svg>',
            };

            for (const [platform, url] of Object.entries(site.social)) {
                const a = document.createElement('a');
                a.href = url;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                a.className = 'social-link';
                a.setAttribute('aria-label', capitalize(platform));
                a.innerHTML = SVG_ICONS[platform.toLowerCase()] || escapeHtml(capitalize(platform));
                DOM.socialLinks.appendChild(a);
            }
        }

        if (site.author && DOM.footerAuthor) {
            DOM.footerAuthor.textContent = site.author;
        }

        if (site.title) {
            document.title = site.title + ' — Photography Portfolio';
        }
    }

    /* -------------------------------------------------------------------
     * RENDER — Highlights
     * ------------------------------------------------------------------- */
    function renderHighlights() {
        if (!portfolioData.highlights || !Array.isArray(portfolioData.highlights) || !DOM.highlightsGrid) return;

        const photos = portfolioData.photos || [];
        DOM.highlightsGrid.innerHTML = '';

        portfolioData.highlights.forEach((hl, i) => {
            const photo = photos.find((p) => p.id === hl.photo_id);
            if (!photo) return;

            const card = document.createElement('div');
            card.className = 'highlight-card';
            card.setAttribute('role', 'button');
            card.setAttribute('tabindex', '0');
            card.setAttribute('aria-label', 'View highlight: ' + photo.title);

            const categoryText = Array.isArray(photo.category)
                ? photo.category.join(' / ')
                : photo.category;

            const imgAttrs = i < 2
                ? 'fetchpriority="high" decoding="async"'
                : 'loading="lazy" decoding="async"';

            const pullquoteHtml = hl.pullquote && hl.pullquote.trim()
                ? `<p class="highlight-pullquote">"${escapeHtml(hl.pullquote)}"</p>`
                : '';

            card.innerHTML = `
                <img src="${escapeHtml(photo.url)}"
                     alt="${escapeHtml(photo.title)}"
                     ${imgAttrs} draggable="false">
                <div class="highlight-overlay">
                    <span class="highlight-category">${escapeHtml(categoryText)}</span>
                    <h4 class="highlight-title">${escapeHtml(photo.title)}</h4>
                    ${pullquoteHtml}
                </div>
            `;

            const openHighlightPhoto = () => {
                if (activeCategory !== 'All') {
                    activeCategory = 'All';
                    updateFilterButtons();
                    renderGallery(false);
                } else {
                    filteredPhotos = photos;
                }
                const idx = filteredPhotos.findIndex((p) => p.id === photo.id);
                if (idx >= 0) openLightbox(idx);
            };

            card.addEventListener('click', openHighlightPhoto);
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openHighlightPhoto();
                }
            });

            DOM.highlightsGrid.appendChild(card);
        });

        requestAnimationFrame(() => {
            DOM.highlightsGrid.querySelectorAll('.highlight-card').forEach((card, i) => {
                setTimeout(() => card.classList.add('visible'), i * 90);
            });
        });
    }

    /* -------------------------------------------------------------------
     * RENDER — Awards & Recognition
     * ------------------------------------------------------------------- */
    function renderAwards() {
        if (!portfolioData.awards || !DOM.awardsGrid) return;

        DOM.awardsGrid.innerHTML = '';
        const trophyIcons = ['🏆', '🥇', '🎖️', '📜'];

        portfolioData.awards.forEach((award, i) => {
            const card = document.createElement('div');
            card.className = 'award-card';

            let photosHtml = '';
            if (award.photos && award.photos.length > 0) {
                photosHtml = `
                    <div class="award-photos">
                        ${award.photos.map((p, pIdx) => `
                            <button type="button" class="award-photo-thumb" data-idx="${pIdx}" aria-label="View award photo ${pIdx + 1} for ${escapeHtml(award.title)}">
                                <img src="${escapeHtml(p)}" alt="${escapeHtml(award.title)} photo ${pIdx + 1}" loading="lazy" decoding="async">
                            </button>
                        `).join('')}
                    </div>
                `;
            }

            card.innerHTML = `
                <div class="award-top-row">
                    <span class="award-icon" aria-hidden="true">${trophyIcons[i % trophyIcons.length]}</span>
                    <span class="award-year">${escapeHtml(String(award.year))}</span>
                </div>
                <h3 class="award-title">${escapeHtml(award.title)}</h3>
                <p class="award-org">${escapeHtml(award.organization)}</p>
                <p class="award-desc">${escapeHtml(award.description)}</p>
                ${photosHtml}
            `;

            if (award.photos && award.photos.length > 0) {
                card.querySelectorAll('.award-photo-thumb').forEach((thumb) => {
                    thumb.addEventListener('click', (e) => {
                        e.stopPropagation();
                        filteredPhotos = award.photos.map((url, idx) => ({
                            id: idx,
                            url,
                            thumbnail: url,
                            title: award.title,
                            description: `${award.organization} — ${award.year}`,
                            category: ['Recognition'],
                        }));
                        openLightbox(parseInt(thumb.dataset.idx, 10));
                    });
                });
            }

            DOM.awardsGrid.appendChild(card);
        });

        requestAnimationFrame(() => {
            DOM.awardsGrid.querySelectorAll('.award-card').forEach((card, i) => {
                setTimeout(() => card.classList.add('visible'), i * 110);
            });
        });
    }

    /* -------------------------------------------------------------------
     * RENDER — Services (with quick booking link)
     * ------------------------------------------------------------------- */
    function renderServices() {
        if (!portfolioData.services || !DOM.servicesGrid) return;

        DOM.servicesGrid.innerHTML = '';

        portfolioData.services.forEach((service) => {
            const card = document.createElement('div');
            card.className = 'service-card';

            const featuresHtml = (service.features || [])
                .map((f) => `<li>${escapeHtml(f)}</li>`)
                .join('');

            card.innerHTML = `
                <div class="service-icon-wrap" aria-hidden="true">
                    <span class="service-icon">${service.icon}</span>
                </div>
                <h3 class="service-title">${escapeHtml(service.title)}</h3>
                <p class="service-desc">${escapeHtml(service.description)}</p>
                <ul class="service-features">
                    ${featuresHtml}
                </ul>
                <button type="button" class="service-inquire-btn">
                    <span>Book This Service</span>
                    <span aria-hidden="true">→</span>
                </button>
            `;

            const inquireBtn = card.querySelector('.service-inquire-btn');
            if (inquireBtn) {
                inquireBtn.addEventListener('click', () => {
                    const matched = SERVICE_QUICK_MAP.find((item) => item.match.test(service.title));
                    if (matched) {
                        selectBookingService(matched.service, matched.category);
                    }
                    const bookingEl = document.getElementById('booking');
                    if (bookingEl) {
                        bookingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                });
            }

            DOM.servicesGrid.appendChild(card);
        });

        requestAnimationFrame(() => {
            DOM.servicesGrid.querySelectorAll('.service-card').forEach((card, i) => {
                setTimeout(() => card.classList.add('visible'), i * 90);
            });
        });
    }

    /* -------------------------------------------------------------------
     * RENDER — Brand / Event / Corporate Portfolios
     * ------------------------------------------------------------------- */
    function renderPortfolios() {
        if (!portfolioData.portfolios || !DOM.portfoliosContent) return;

        DOM.portfoliosContent.innerHTML = '';

        portfolioData.portfolios.forEach((folder) => {
            const photos = Array.isArray(folder.photos) ? folder.photos : [];
            const card = document.createElement('div');
            card.className = 'project-folder clickable-folder';
            card.setAttribute('role', 'button');
            card.setAttribute('tabindex', '0');
            card.setAttribute('aria-label', `Open ${folder.type} collection (${photos.length} photos)`);

            const previewPhotos = photos.slice(0, 3);
            let previewClass = 'project-folder-preview';
            if (previewPhotos.length === 1) previewClass += ' preview-single';
            else if (previewPhotos.length === 2) previewClass += ' preview-double';

            const previewHtml = previewPhotos.length > 0
                ? `<div class="${previewClass}">
                    ${previewPhotos.map((p) => `
                        <div class="folder-preview-shot">
                            <img src="${escapeHtml(p.url)}" alt="${escapeHtml(p.title || folder.type)}" loading="lazy" decoding="async" draggable="false">
                        </div>
                    `).join('')}
                   </div>`
                : '';

            card.innerHTML = `
                ${previewHtml}
                <div class="project-folder-header">
                    <svg class="folder-icon-svg" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-2z"/>
                    </svg>
                    <h3 class="project-folder-name">${escapeHtml(folder.type)}</h3>
                </div>
                <div class="project-folder-body">
                    <p class="project-folder-desc">${escapeHtml(folder.description)}</p>
                    <div class="project-folder-footer">
                        <span class="project-folder-type-badge">${folder.icon} ${escapeHtml(photos.length + ' Photos')}</span>
                        <span class="project-folder-cta">View Set →</span>
                    </div>
                </div>
            `;

            const openFolder = () => {
                if (photos.length === 0) return;
                filteredPhotos = photos.map((p) => ({
                    ...p,
                    category: p.category || folder.type,
                }));
                openLightbox(0);
            };

            card.addEventListener('click', openFolder);
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openFolder();
                }
            });

            DOM.portfoliosContent.appendChild(card);
        });

        requestAnimationFrame(() => {
            DOM.portfoliosContent.querySelectorAll('.project-folder').forEach((card, i) => {
                setTimeout(() => card.classList.add('visible'), i * 80);
            });
        });
    }

    /* -------------------------------------------------------------------
     * RENDER — Clients Marquee
     * ------------------------------------------------------------------- */
    function renderClients() {
        if (!portfolioData.clients || !DOM.clientsMarquee) return;

        DOM.clientsMarquee.innerHTML = '';

        function buildClientItems(isDuplicate = false) {
            const fragment = document.createDocumentFragment();
            portfolioData.clients.forEach((client) => {
                const item = document.createElement('div');
                item.className = 'client-item';
                if (isDuplicate) item.setAttribute('aria-hidden', 'true');

                if (client.logo) {
                    const card = document.createElement('div');
                    card.className = 'client-logo-card';
                    card.title = client.name || '';

                    const img = document.createElement('img');
                    img.src = client.logo;
                    img.alt = isDuplicate ? '' : (client.name || 'Client logo');
                    img.className = 'client-logo-img' + (client.logo_invert ? ' is-inverted' : '');
                    img.decoding = 'async';
                    img.draggable = false;

                    const fallback = document.createElement('span');
                    fallback.className = 'client-name';
                    fallback.textContent = client.name || '';
                    fallback.hidden = true;

                    img.addEventListener('error', () => {
                        img.hidden = true;
                        card.classList.add('is-fallback');
                        fallback.hidden = false;
                    });

                    card.appendChild(img);
                    card.appendChild(fallback);
                    item.appendChild(card);
                } else {
                    const nameSpan = document.createElement('span');
                    nameSpan.className = 'client-name';
                    nameSpan.textContent = client.name || '';
                    item.appendChild(nameSpan);
                }

                const dot = document.createElement('span');
                dot.className = 'client-dot';
                dot.setAttribute('aria-hidden', 'true');
                item.appendChild(dot);

                fragment.appendChild(item);
            });
            return fragment;
        }

        DOM.clientsMarquee.appendChild(buildClientItems(false));
        DOM.clientsMarquee.appendChild(buildClientItems(true));
    }

    /* -------------------------------------------------------------------
     * RENDER — Testimonials
     * ------------------------------------------------------------------- */
    function renderTestimonials() {
        if (!portfolioData.testimonials || !DOM.testimonialsCarousel) return;

        DOM.testimonialsCarousel.innerHTML = '';
        if (DOM.testimonialsDots) DOM.testimonialsDots.innerHTML = '';

        const total = portfolioData.testimonials.length;

        portfolioData.testimonials.forEach((t, i) => {
            const card = document.createElement('div');
            card.className = 'testimonial-card' + (i === 0 ? ' active' : '');
            card.setAttribute('data-index', i);

            const rating = Math.max(0, Math.min(5, Number(t.rating) || 5));
            const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);

            card.innerHTML = `
                <div class="testimonial-quote-mark" aria-hidden="true">“</div>
                <p class="testimonial-quote">${escapeHtml(t.quote)}</p>
                <div class="testimonial-stars" aria-label="${rating} out of 5 stars">${stars}</div>
                <p class="testimonial-author">${escapeHtml(t.name)}</p>
                <p class="testimonial-role">${escapeHtml(t.role)}</p>
            `;

            DOM.testimonialsCarousel.appendChild(card);

            if (DOM.testimonialsDots) {
                const dot = document.createElement('button');
                dot.type = 'button';
                dot.className = 'testimonial-dot' + (i === 0 ? ' active' : '');
                dot.setAttribute('aria-label', 'View testimonial from ' + t.name);
                dot.addEventListener('click', () => goToTestimonial(i));
                DOM.testimonialsDots.appendChild(dot);
            }
        });

        if (DOM.testimonialPrev && !DOM.testimonialPrev._wired) {
            DOM.testimonialPrev._wired = true;
            DOM.testimonialPrev.addEventListener('click', () => {
                const prev = (activeTestimonial - 1 + total) % total;
                goToTestimonial(prev);
            });
        }

        if (DOM.testimonialNext && !DOM.testimonialNext._wired) {
            DOM.testimonialNext._wired = true;
            DOM.testimonialNext.addEventListener('click', () => {
                const next = (activeTestimonial + 1) % total;
                goToTestimonial(next);
            });
        }

        if (DOM.testimonialsShell && !DOM.testimonialsShell._hoverWired) {
            DOM.testimonialsShell._hoverWired = true;
            DOM.testimonialsShell.addEventListener('mouseenter', stopTestimonialAutoRotation);
            DOM.testimonialsShell.addEventListener('mouseleave', startTestimonialAutoRotation);
        }

        activeTestimonial = 0;
        startTestimonialAutoRotation();
    }

    function goToTestimonial(index) {
        if (!DOM.testimonialsCarousel) return;
        const cards = DOM.testimonialsCarousel.querySelectorAll('.testimonial-card');
        const dots = DOM.testimonialsDots ? DOM.testimonialsDots.querySelectorAll('.testimonial-dot') : [];

        cards.forEach((c) => c.classList.remove('active'));
        dots.forEach((d) => d.classList.remove('active'));

        activeTestimonial = index;
        if (cards[index]) cards[index].classList.add('active');
        if (dots[index]) dots[index].classList.add('active');

        startTestimonialAutoRotation();
    }

    function stopTestimonialAutoRotation() {
        if (testimonialTimer) {
            clearInterval(testimonialTimer);
            testimonialTimer = null;
        }
    }

    function startTestimonialAutoRotation() {
        stopTestimonialAutoRotation();
        if (!portfolioData || !portfolioData.testimonials || portfolioData.testimonials.length <= 1) return;

        testimonialTimer = setInterval(() => {
            const next = (activeTestimonial + 1) % portfolioData.testimonials.length;
            goToTestimonial(next);
        }, 5500);
    }

    /* -------------------------------------------------------------------
     * RENDER — Filters & Gallery
     * ------------------------------------------------------------------- */
    function renderFilters() {
        if (!DOM.filterBar || !portfolioData.categories) return;

        DOM.filterBar.innerHTML = '';

        portfolioData.categories.forEach((cat) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'filter-btn' + (cat === activeCategory ? ' active' : '');
            btn.textContent = cat;
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-selected', String(cat === activeCategory));
            btn.setAttribute('aria-label', 'Filter by ' + cat);
            btn.addEventListener('click', () => {
                if (activeCategory === cat) return;
                activeCategory = cat;
                updateFilterButtons();
                renderGallery(true);
            });
            DOM.filterBar.appendChild(btn);
        });
    }

    function updateFilterButtons() {
        if (!DOM.filterBar) return;
        DOM.filterBar.querySelectorAll('.filter-btn').forEach((btn) => {
            const isActive = btn.textContent === activeCategory;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-selected', String(isActive));
        });
    }

    function getFilteredGalleryPhotos() {
        if (!portfolioData || !Array.isArray(portfolioData.photos)) return [];
        if (activeCategory === 'All') return portfolioData.photos;
        return portfolioData.photos.filter((p) => {
            if (Array.isArray(p.category)) return p.category.includes(activeCategory);
            return p.category === activeCategory;
        });
    }

    function renderGallery(animate = true) {
        if (!DOM.galleryGrid || !portfolioData.photos) return;

        filteredPhotos = getFilteredGalleryPhotos();
        galleryVisibleCount = Math.min(GALLERY_PAGE_SIZE, filteredPhotos.length);

        function updateGalleryStatus(shownCount) {
            if (!DOM.galleryCountStatus) return;
            if (filteredPhotos.length === 0) {
                DOM.galleryCountStatus.textContent = '0 works in this category';
                return;
            }
            const label = activeCategory === 'All' ? 'total works' : `in ${activeCategory}`;
            DOM.galleryCountStatus.textContent = `Showing ${shownCount} of ${filteredPhotos.length} ${label}`;
        }

        function updateLoadMore() {
            const total = filteredPhotos.length;
            const shown = Math.min(galleryVisibleCount, total);
            const remaining = total - shown;
            updateGalleryStatus(shown);

            if (!DOM.loadMoreWrap) return;

            if (total === 0) {
                DOM.loadMoreWrap.classList.add('hidden');
                DOM.loadMoreWrap.classList.remove('visible', 'all-loaded');
                if (DOM.showLessBtn) DOM.showLessBtn.hidden = true;
                return;
            }

            DOM.loadMoreWrap.classList.remove('hidden');

            if (remaining <= 0) {
                DOM.loadMoreWrap.classList.add('all-loaded', 'visible');
            } else {
                DOM.loadMoreWrap.classList.remove('all-loaded');
                setTimeout(() => DOM.loadMoreWrap.classList.add('visible'), 160);

                if (DOM.loadMoreCount) {
                    const prev = DOM.loadMoreCount.textContent;
                    DOM.loadMoreCount.textContent = `+${remaining}`;
                    if (prev !== `+${remaining}`) {
                        DOM.loadMoreCount.classList.remove('pop');
                        void DOM.loadMoreCount.offsetWidth;
                        DOM.loadMoreCount.classList.add('pop');
                    }
                }
            }

            if (DOM.showLessBtn) {
                DOM.showLessBtn.hidden = shown <= GALLERY_PAGE_SIZE;
            }
        }

        function buildCards(startIndex, count, appendMode = false) {
            if (!appendMode) DOM.galleryGrid.innerHTML = '';

            if (filteredPhotos.length === 0) {
                DOM.galleryGrid.innerHTML =
                    '<div class="gallery-loading"><p>No photos in this category yet.</p></div>';
                updateLoadMore();
                return;
            }

            const slice = filteredPhotos.slice(startIndex, startIndex + count);
            const firstNewIndex = DOM.galleryGrid.querySelectorAll('.photo-card').length;

            slice.forEach((photo, sliceIdx) => {
                const index = startIndex + sliceIdx;
                const card = document.createElement('div');
                card.className = 'photo-card';
                card.setAttribute('data-index', index);
                card.setAttribute('role', 'button');
                card.setAttribute('tabindex', '0');
                card.setAttribute('aria-label', 'View ' + photo.title);

                const categoryLabel = Array.isArray(photo.category)
                    ? photo.category.join(', ')
                    : photo.category;

                card.innerHTML = `
                    <img src="${escapeHtml(photo.thumbnail || photo.url)}"
                         alt="${escapeHtml(photo.title)}"
                         loading="lazy"
                         decoding="async"
                         draggable="false">
                    <div class="photo-card-overlay">
                        <span class="photo-card-category">${escapeHtml(categoryLabel)}</span>
                        <h3 class="photo-card-title">${escapeHtml(photo.title)}</h3>
                        <p class="photo-card-desc">${escapeHtml(photo.description)}</p>
                    </div>
                `;

                card.addEventListener('click', () => {
                    filteredPhotos = getFilteredGalleryPhotos();
                    openLightbox(index);
                });
                card.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        filteredPhotos = getFilteredGalleryPhotos();
                        openLightbox(index);
                    }
                });

                DOM.galleryGrid.appendChild(card);
            });

            requestAnimationFrame(() => {
                const allCards = DOM.galleryGrid.querySelectorAll('.photo-card');
                allCards.forEach((card, i) => {
                    if (i >= firstNewIndex) {
                        setTimeout(() => card.classList.add('visible'), (i - firstNewIndex) * 55);
                    }
                });
            });

            updateLoadMore();
        }

        if (DOM.loadMoreBtn && !DOM.loadMoreBtn._wired) {
            DOM.loadMoreBtn._wired = true;
            DOM.loadMoreBtn.addEventListener('click', () => {
                DOM.loadMoreBtn.classList.add('loading');
                DOM.loadMoreBtn.disabled = true;

                const start = galleryVisibleCount;
                galleryVisibleCount = Math.min(galleryVisibleCount + GALLERY_PAGE_SIZE, filteredPhotos.length);

                setTimeout(() => {
                    buildCards(start, GALLERY_PAGE_SIZE, true);
                    DOM.loadMoreBtn.classList.remove('loading');
                    DOM.loadMoreBtn.disabled = false;
                }, 280);
            });
        }

        if (DOM.showLessBtn && !DOM.showLessBtn._wired) {
            DOM.showLessBtn._wired = true;
            DOM.showLessBtn.addEventListener('click', () => {
                renderGallery(true);
                const gallerySection = document.getElementById('gallery');
                if (gallerySection) {
                    gallerySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
        }

        if (animate) {
            DOM.galleryGrid.classList.add('filtering');
            if (DOM.loadMoreWrap) DOM.loadMoreWrap.classList.remove('visible');
            setTimeout(() => {
                buildCards(0, GALLERY_PAGE_SIZE, false);
                DOM.galleryGrid.classList.remove('filtering');
            }, 200);
        } else {
            buildCards(0, GALLERY_PAGE_SIZE, false);
        }
    }

    /* -------------------------------------------------------------------
     * LIGHTBOX — Accessible Full-Screen Viewer
     * ------------------------------------------------------------------- */
    function openLightbox(index) {
        if (!DOM.lightbox || filteredPhotos.length === 0) return;
        lastFocusedElement = document.activeElement;
        lightboxIndex = index;
        updateLightboxContent();
        DOM.lightbox.classList.add('active');
        DOM.lightbox.setAttribute('aria-hidden', 'false');
        document.body.classList.add('lightbox-open');
        if (DOM.lbClose) DOM.lbClose.focus();
    }

    function closeLightbox() {
        if (!DOM.lightbox) return;
        DOM.lightbox.classList.remove('active');
        DOM.lightbox.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('lightbox-open');
        lightboxIndex = -1;

        filteredPhotos = getFilteredGalleryPhotos();

        if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
            lastFocusedElement.focus();
            lastFocusedElement = null;
        }
    }

    function navigateLightbox(direction) {
        if (filteredPhotos.length === 0) return;
        lightboxIndex = (lightboxIndex + direction + filteredPhotos.length) % filteredPhotos.length;
        updateLightboxContent();
    }

    function updateLightboxContent() {
        const photo = filteredPhotos[lightboxIndex];
        if (!photo) return;

        if (DOM.lbImage) {
            DOM.lbImage.style.opacity = '0.35';
            DOM.lbImage.onload = () => {
                DOM.lbImage.style.opacity = '1';
            };
            DOM.lbImage.src = photo.url;
            DOM.lbImage.alt = photo.title || 'Portfolio photograph';
        }

        if (DOM.lbCategory) {
            const cat = Array.isArray(photo.category) ? photo.category.join(' / ') : (photo.category || '');
            DOM.lbCategory.textContent = cat;
        }
        if (DOM.lbCounter) {
            DOM.lbCounter.textContent = `${lightboxIndex + 1} / ${filteredPhotos.length}`;
        }
        if (DOM.lbTitle) DOM.lbTitle.textContent = photo.title || '';
        if (DOM.lbDesc) DOM.lbDesc.textContent = photo.description || '';
    }

    if (DOM.lbClose) DOM.lbClose.addEventListener('click', closeLightbox);
    if (DOM.lbPrev) DOM.lbPrev.addEventListener('click', () => navigateLightbox(-1));
    if (DOM.lbNext) DOM.lbNext.addEventListener('click', () => navigateLightbox(1));

    if (DOM.lightbox) {
        DOM.lightbox.addEventListener('click', (e) => {
            if (e.target === DOM.lightbox) closeLightbox();
        });
    }

    document.addEventListener('keydown', (e) => {
        if (!DOM.lightbox || !DOM.lightbox.classList.contains('active')) return;
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') navigateLightbox(-1);
        if (e.key === 'ArrowRight') navigateLightbox(1);

        if (e.key === 'Tab') {
            const focusables = [DOM.lbClose, DOM.lbPrev, DOM.lbNext].filter(Boolean);
            if (focusables.length === 0) return;
            const currentIdx = focusables.indexOf(document.activeElement);
            if (e.shiftKey && (currentIdx <= 0)) {
                e.preventDefault();
                focusables[focusables.length - 1].focus();
            } else if (!e.shiftKey && (currentIdx === focusables.length - 1 || currentIdx === -1)) {
                e.preventDefault();
                focusables[0].focus();
            }
        }
    });

    (function setupSwipe() {
        let touchStartX = 0;
        if (!DOM.lightbox) return;

        DOM.lightbox.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
        }, { passive: true });

        DOM.lightbox.addEventListener('touchend', (e) => {
            const dx = e.changedTouches[0].screenX - touchStartX;
            if (Math.abs(dx) > 50) {
                navigateLightbox(dx > 0 ? -1 : 1);
            }
        }, { passive: true });
    })();

    /* -------------------------------------------------------------------
     * HEADER, MOBILE DRAWER & SCROLL SPY
     * ------------------------------------------------------------------- */
    function setupHeader() {
        let ticking = false;
        const onScroll = () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    if (DOM.header) DOM.header.classList.toggle('scrolled', window.scrollY > 40);
                    ticking = false;
                });
                ticking = true;
            }
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        if (DOM.header) DOM.header.classList.toggle('scrolled', window.scrollY > 40);
    }

    function setupMobileMenu() {
        if (!DOM.mobileToggle || !DOM.mainNav) return;

        const openMenu = () => {
            DOM.mobileToggle.classList.add('active');
            DOM.mobileToggle.setAttribute('aria-expanded', 'true');
            DOM.mainNav.classList.add('open');
            document.body.classList.add('menu-open');
            if (DOM.navBackdrop) DOM.navBackdrop.classList.add('active');
        };

        const closeMenu = () => {
            DOM.mobileToggle.classList.remove('active');
            DOM.mobileToggle.setAttribute('aria-expanded', 'false');
            DOM.mainNav.classList.remove('open');
            document.body.classList.remove('menu-open');
            if (DOM.navBackdrop) DOM.navBackdrop.classList.remove('active');
        };

        DOM.mobileToggle.addEventListener('click', () => {
            DOM.mainNav.classList.contains('open') ? closeMenu() : openMenu();
        });

        DOM.mainNav.querySelectorAll('.nav-link').forEach((link) => {
            link.addEventListener('click', closeMenu);
        });

        if (DOM.navBackdrop) {
            DOM.navBackdrop.addEventListener('click', closeMenu);
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && DOM.mainNav.classList.contains('open')) {
                closeMenu();
                DOM.mobileToggle.focus();
            }
        });
    }

    function setupScrollSpy() {
        const navLinks = Array.from($$('.main-nav .nav-link[href^="#"]'));
        if (navLinks.length === 0) return;

        const sections = navLinks
            .map((link) => document.querySelector(link.getAttribute('href')))
            .filter(Boolean);

        if (sections.length === 0) return;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const id = '#' + entry.target.id;
                    navLinks.forEach((link) => {
                        link.classList.toggle('active', link.getAttribute('href') === id);
                    });
                });
            },
            { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
        );

        sections.forEach((sec) => observer.observe(sec));
    }

    function setupSmoothScroll() {
        document.querySelectorAll('a[href^="#"]').forEach((link) => {
            link.addEventListener('click', (e) => {
                const href = link.getAttribute('href');
                if (!href || href === '#') return;
                const target = document.querySelector(href);
                if (target) {
                    e.preventDefault();
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
        });
    }

    /* -------------------------------------------------------------------
     * INTERACTIVE CLIENT BOOKING SYSTEM
     * ------------------------------------------------------------------- */
    let bookingEls = null;

    function initBookingSystem() {
        const form = $('#booking-form');
        if (!form) return;

        bookingEls = {
            form,
            serviceCards: Array.from($$('.booking-service-card')),
            categoryPills: $('#booking-category-pills'),
            customCatWrap: $('#custom-category-wrap'),
            customCatInput: $('#booking-custom-category'),
            nameInput: $('#booking-name'),
            emailInput: $('#booking-email'),
            phoneInput: $('#booking-phone'),
            dateInput: $('#booking-date'),
            dateFlexCheck: $('#booking-date-flexible'),
            dateReqMark: $('#date-req-mark'),
            locationInput: $('#booking-location'),
            durationSelect: $('#booking-duration'),
            tierSelect: $('#booking-tier'),
            budgetInput: $('#booking-budget-note'),
            notesInput: $('#booking-notes'),
            notesCounter: $('#booking-notes-count'),
            sumService: $('#sum-service'),
            sumCategory: $('#sum-category'),
            sumDate: $('#sum-date'),
            sumLocation: $('#sum-location'),
            sumDuration: $('#sum-duration'),
            sumTier: $('#sum-tier'),
            sumBudgetRow: $('#sum-budget-row'),
            sumBudget: $('#sum-budget'),
            sumClient: $('#sum-client'),
            sumStatusPill: $('#summary-status-pill'),
            quickEmail: $('#summary-quick-email'),
            quickWhatsapp: $('#summary-quick-whatsapp'),
            quickMessenger: $('#summary-quick-messenger'),
            quickCopy: $('#summary-quick-copy'),
            confirmation: $('#booking-confirmation'),
            confirmRef: $('#confirm-ref-id'),
            confirmText: $('#confirm-summary-text'),
            mailtoBtn: $('#booking-mailto-btn'),
            whatsappBtn: $('#booking-whatsapp-btn'),
            messengerBtn: $('#booking-messenger-btn'),
            copyBtn: $('#booking-copy-btn'),
            copyLabel: $('#booking-copy-label'),
            dispatchStatus: $('#dispatch-status-msg'),
            editBtn: $('#booking-edit-btn'),
            resetBtn: $('#booking-reset-btn'),
        };

        /* Prevent selecting past dates */
        if (bookingEls.dateInput) {
            bookingEls.dateInput.min = getTodayIsoDate();
        }

        /* Service card selection */
        bookingEls.serviceCards.forEach((card) => {
            card.addEventListener('click', () => {
                selectBookingService(card.dataset.service);
            });
        });

        /* Flexible date toggle */
        if (bookingEls.dateFlexCheck && bookingEls.dateInput) {
            bookingEls.dateFlexCheck.addEventListener('change', () => {
                bookingState.dateFlexible = bookingEls.dateFlexCheck.checked;
                bookingEls.dateInput.disabled = bookingState.dateFlexible;
                bookingEls.dateInput.required = !bookingState.dateFlexible;
                if (bookingEls.dateReqMark) {
                    bookingEls.dateReqMark.style.display = bookingState.dateFlexible ? 'none' : '';
                }
                if (bookingState.dateFlexible) {
                    clearFieldError(bookingEls.dateInput);
                }
                updateBookingSummary();
            });
        }

        /* Live state sync on inputs */
        const syncBindings = [
            [bookingEls.customCatInput, 'customCategory'],
            [bookingEls.nameInput, 'name'],
            [bookingEls.emailInput, 'email'],
            [bookingEls.phoneInput, 'phone'],
            [bookingEls.dateInput, 'date'],
            [bookingEls.locationInput, 'location'],
            [bookingEls.durationSelect, 'duration'],
            [bookingEls.tierSelect, 'tier'],
            [bookingEls.budgetInput, 'budgetNote'],
            [bookingEls.notesInput, 'notes'],
        ];

        syncBindings.forEach(([el, key]) => {
            if (!el) return;
            const eventName = el.tagName === 'SELECT' || el.type === 'date' ? 'change' : 'input';
            el.addEventListener(eventName, () => {
                bookingState[key] = el.value;
                clearFieldError(el);
                if (key === 'notes' && bookingEls.notesCounter) {
                    bookingEls.notesCounter.textContent = `${el.value.length} / 800`;
                }
                updateBookingSummary();
            });
        });

        /* Form submission -> validate -> show confirmation & one-click dispatch */
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!validateBookingForm()) return;
            showBookingConfirmation();
        });

        /* Quick copy & confirmation dispatch actions */
        if (bookingEls.quickCopy) {
            bookingEls.quickCopy.addEventListener('click', () => {
                copyTextToClipboard(buildBookingSummaryText(bookingState.refId || 'DRAFT')).then((ok) => {
                    if (!ok) return;
                    const original = bookingEls.quickCopy.textContent;
                    bookingEls.quickCopy.textContent = 'Copied ✓';
                    setTimeout(() => { bookingEls.quickCopy.textContent = original; }, 2200);
                });
            });
        }

        if (bookingEls.quickMessenger) {
            bookingEls.quickMessenger.addEventListener('click', () => {
                copyTextToClipboard(buildBookingSummaryText(bookingState.refId || 'DRAFT'));
            });
        }

        if (bookingEls.copyBtn) {
            bookingEls.copyBtn.addEventListener('click', () => {
                const text = buildBookingSummaryText(bookingState.refId);
                copyTextToClipboard(text).then((ok) => {
                    if (bookingEls.copyLabel) {
                        bookingEls.copyLabel.textContent = ok ? 'Copied to Clipboard ✓' : 'Select & Copy Above';
                    }
                    if (bookingEls.copyBtn) bookingEls.copyBtn.classList.toggle('copied', ok);
                    if (bookingEls.dispatchStatus) {
                        bookingEls.dispatchStatus.textContent = ok
                            ? 'Booking summary copied! You can paste it anywhere.'
                            : 'Could not auto-copy — please select the text above.';
                    }
                    setTimeout(() => {
                        if (bookingEls.copyLabel) bookingEls.copyLabel.textContent = 'Copy Booking Summary';
                        if (bookingEls.copyBtn) bookingEls.copyBtn.classList.remove('copied');
                    }, 2600);
                });
            });
        }

        if (bookingEls.messengerBtn) {
            bookingEls.messengerBtn.addEventListener('click', () => {
                const text = buildBookingSummaryText(bookingState.refId);
                copyTextToClipboard(text).then((ok) => {
                    if (bookingEls.dispatchStatus) {
                        bookingEls.dispatchStatus.textContent = ok
                            ? `Opening Messenger (${BOOKING_CONFIG.messengerHandle}) — summary copied so you can paste it right into chat!`
                            : `Opening Messenger (${BOOKING_CONFIG.messengerHandle}).`;
                    }
                });
            });
        }

        if (bookingEls.editBtn) {
            bookingEls.editBtn.addEventListener('click', () => {
                bookingEls.confirmation.hidden = true;
                bookingEls.form.hidden = false;
                if (bookingEls.dispatchStatus) bookingEls.dispatchStatus.textContent = '';
            });
        }

        if (bookingEls.resetBtn) {
            bookingEls.resetBtn.addEventListener('click', resetBookingForm);
        }

        renderBookingCategoryPills();
        updateBookingSummary();
    }

    function selectBookingService(serviceName, preferredCategory) {
        if (!SERVICE_CATEGORY_MAP[serviceName]) return;
        bookingState.service = serviceName;

        if (bookingEls) {
            bookingEls.serviceCards.forEach((card) => {
                const isSelected = card.dataset.service === serviceName;
                card.classList.toggle('active', isSelected);
                card.setAttribute('aria-checked', String(isSelected));
            });
        }

        const options = SERVICE_CATEGORY_MAP[serviceName];
        if (preferredCategory && options.includes(preferredCategory)) {
            bookingState.category = preferredCategory;
        } else if (!options.includes(bookingState.category)) {
            bookingState.category = options[0];
        }

        renderBookingCategoryPills();
        updateBookingSummary();
    }

    function renderBookingCategoryPills() {
        if (!bookingEls || !bookingEls.categoryPills) return;

        const options = SERVICE_CATEGORY_MAP[bookingState.service] || SERVICE_CATEGORY_MAP['Photography'];
        bookingEls.categoryPills.innerHTML = '';

        options.forEach((cat) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            const isActive = cat === bookingState.category;
            btn.className = 'booking-cat-pill' + (isActive ? ' active' : '');
            btn.textContent = cat;
            btn.setAttribute('role', 'radio');
            btn.setAttribute('aria-checked', String(isActive));

            btn.addEventListener('click', () => {
                bookingState.category = cat;
                renderBookingCategoryPills();
                updateBookingSummary();
            });

            bookingEls.categoryPills.appendChild(btn);
        });

        if (bookingEls.customCatWrap) {
            bookingEls.customCatWrap.hidden = bookingState.category !== 'Custom Project';
        }
    }

    function getResolvedCategory() {
        if (bookingState.category === 'Custom Project' && bookingState.customCategory.trim()) {
            return `Custom Project (${bookingState.customCategory.trim()})`;
        }
        return bookingState.category;
    }

    function getFormattedDate() {
        if (bookingState.dateFlexible) return 'Flexible / To Be Discussed';
        if (!bookingState.date) return '';
        const parts = bookingState.date.split('-');
        if (parts.length !== 3) return bookingState.date;
        const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        if (Number.isNaN(dt.getTime())) return bookingState.date;
        return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    function updateBookingSummary() {
        if (!bookingEls) return;

        const dateDisplay = getFormattedDate();
        const locationDisplay = bookingState.location.trim();
        const clientDisplay = bookingState.name.trim();
        const budgetDisplay = bookingState.budgetNote.trim();

        bookingEls.sumService.textContent = bookingState.service;
        bookingEls.sumCategory.textContent = getResolvedCategory();

        if (dateDisplay) {
            bookingEls.sumDate.textContent = dateDisplay;
            bookingEls.sumDate.classList.remove('summary-placeholder');
        } else {
            bookingEls.sumDate.textContent = 'Select a date';
            bookingEls.sumDate.classList.add('summary-placeholder');
        }

        if (locationDisplay) {
            bookingEls.sumLocation.textContent = locationDisplay;
            bookingEls.sumLocation.classList.remove('summary-placeholder');
        } else {
            bookingEls.sumLocation.textContent = 'Not specified yet';
            bookingEls.sumLocation.classList.add('summary-placeholder');
        }

        bookingEls.sumDuration.textContent = bookingState.duration;
        bookingEls.sumTier.textContent = bookingState.tier;

        if (budgetDisplay) {
            bookingEls.sumBudget.textContent = budgetDisplay;
            bookingEls.sumBudgetRow.hidden = false;
        } else {
            bookingEls.sumBudgetRow.hidden = true;
        }

        if (clientDisplay) {
            bookingEls.sumClient.textContent = clientDisplay;
            bookingEls.sumClient.classList.remove('summary-placeholder');
        } else {
            bookingEls.sumClient.textContent = 'Enter your name';
            bookingEls.sumClient.classList.add('summary-placeholder');
        }

        const hasCoreFields = Boolean(
            clientDisplay &&
            bookingState.email.trim() &&
            bookingState.phone.trim() &&
            (bookingState.dateFlexible || bookingState.date) &&
            locationDisplay
        );

        if (bookingEls.sumStatusPill) {
            bookingEls.sumStatusPill.textContent = hasCoreFields ? 'Ready to Send' : 'Drafting';
            bookingEls.sumStatusPill.classList.toggle('is-ready', hasCoreFields);
        }

        const draftText = buildBookingSummaryText(bookingState.refId || 'DRAFT');
        if (bookingEls.quickEmail) {
            bookingEls.quickEmail.href = buildMailtoUrl(draftText);
        }
        if (bookingEls.quickWhatsapp) {
            bookingEls.quickWhatsapp.href = buildWhatsAppUrl(draftText);
        }
        if (bookingEls.quickMessenger) {
            bookingEls.quickMessenger.href = BOOKING_CONFIG.messengerUrl;
        }
    }

    function validateBookingForm() {
        if (!bookingEls) return false;
        let firstInvalid = null;

        const markInvalid = (input, errorId, message) => {
            if (!input) return;
            input.classList.add('is-invalid');
            input.setAttribute('aria-invalid', 'true');
            const errEl = document.getElementById(errorId);
            if (errEl) errEl.textContent = message;
            if (!firstInvalid) firstInvalid = input;
        };

        const nameVal = bookingEls.nameInput.value.trim();
        const emailVal = bookingEls.emailInput.value.trim();
        const phoneVal = bookingEls.phoneInput.value.trim();
        const dateVal = bookingEls.dateInput.value.trim();
        const locationVal = bookingEls.locationInput.value.trim();

        if (nameVal.length < 2) {
            markInvalid(bookingEls.nameInput, 'error-booking-name', 'Please enter your name (at least 2 characters).');
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal)) {
            markInvalid(bookingEls.emailInput, 'error-booking-email', 'Please enter a valid email address.');
        }
        if (phoneVal.replace(/\D/g, '').length < 7) {
            markInvalid(bookingEls.phoneInput, 'error-booking-phone', 'Please enter a valid phone or WhatsApp number.');
        }
        if (!bookingState.dateFlexible && !dateVal) {
            markInvalid(bookingEls.dateInput, 'error-booking-date', 'Please choose a preferred date or check "Flexible".');
        }
        if (locationVal.length < 2) {
            markInvalid(bookingEls.locationInput, 'error-booking-location', 'Please enter a shoot city or venue.');
        }

        if (firstInvalid) {
            firstInvalid.focus();
            return false;
        }
        return true;
    }

    function clearFieldError(input) {
        if (!input || !input.id) return;
        input.classList.remove('is-invalid');
        input.removeAttribute('aria-invalid');
        const errEl = document.getElementById('error-' + input.id);
        if (errEl) errEl.textContent = '';
    }

    function showBookingConfirmation() {
        if (!bookingEls) return;

        bookingState.refId = generateBookingRef();
        const summaryText = buildBookingSummaryText(bookingState.refId);

        bookingEls.confirmRef.textContent = bookingState.refId;
        bookingEls.confirmText.textContent = summaryText;

        bookingEls.mailtoBtn.href = buildMailtoUrl(summaryText);
        bookingEls.whatsappBtn.href = buildWhatsAppUrl(summaryText);
        bookingEls.messengerBtn.href = BOOKING_CONFIG.messengerUrl;
        if (bookingEls.dispatchStatus) bookingEls.dispatchStatus.textContent = '';

        bookingEls.form.hidden = true;
        bookingEls.confirmation.hidden = false;
        bookingEls.confirmation.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function resetBookingForm() {
        if (!bookingEls) return;
        bookingEls.form.reset();

        bookingState.service = 'Photography';
        bookingState.category = 'Commercial / Brand';
        bookingState.customCategory = '';
        bookingState.name = '';
        bookingState.email = '';
        bookingState.phone = '';
        bookingState.date = '';
        bookingState.dateFlexible = false;
        bookingState.location = '';
        bookingState.duration = bookingEls.durationSelect ? bookingEls.durationSelect.value : 'Half Day (Up to 4 Hours)';
        bookingState.tier = bookingEls.tierSelect ? bookingEls.tierSelect.value : 'Standard — Extended Coverage & Edits';
        bookingState.budgetNote = '';
        bookingState.notes = '';
        bookingState.refId = '';

        if (bookingEls.dateInput) {
            bookingEls.dateInput.disabled = false;
            bookingEls.dateInput.required = true;
        }
        if (bookingEls.dateReqMark) bookingEls.dateReqMark.style.display = '';
        if (bookingEls.notesCounter) bookingEls.notesCounter.textContent = '0 / 800';

        [
            bookingEls.nameInput,
            bookingEls.emailInput,
            bookingEls.phoneInput,
            bookingEls.dateInput,
            bookingEls.locationInput,
        ].forEach(clearFieldError);

        selectBookingService('Photography', 'Commercial / Brand');
        bookingEls.confirmation.hidden = true;
        bookingEls.form.hidden = false;
        updateBookingSummary();
    }

    function buildBookingSummaryText(refId) {
        const lines = [
            `SESSION BOOKING INQUIRY (${refId})`,
            '----------------------------------------',
            `Service: ${bookingState.service}`,
            `Category: ${getResolvedCategory()}`,
            `Preferred Date: ${getFormattedDate() || 'Not specified'}`,
            `Location: ${bookingState.location.trim() || 'Not specified'}`,
            `Duration: ${bookingState.duration}`,
            `Package / Tier: ${bookingState.tier}`,
        ];

        if (bookingState.budgetNote.trim()) {
            lines.push(`Target Budget: ${bookingState.budgetNote.trim()}`);
        }

        lines.push(
            '',
            'CLIENT CONTACT',
            `Name: ${bookingState.name.trim() || 'Not provided'}`,
            `Email: ${bookingState.email.trim() || 'Not provided'}`,
            `Phone / WhatsApp: ${bookingState.phone.trim() || 'Not provided'}`
        );

        if (bookingState.notes.trim()) {
            lines.push('', 'PROJECT BRIEF / NOTES', bookingState.notes.trim());
        }

        return lines.join('\n');
    }

    function buildMailtoUrl(summaryText) {
        const subject = `Session Booking Inquiry — ${bookingState.service} (${getResolvedCategory()})`;
        return `mailto:${encodeURIComponent(BOOKING_CONFIG.contactEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(summaryText)}`;
    }

    function buildWhatsAppUrl(summaryText) {
        const prefix = BOOKING_CONFIG.whatsappNumber ? BOOKING_CONFIG.whatsappNumber : '';
        return `https://wa.me/${prefix}?text=${encodeURIComponent(summaryText)}`;
    }

    function generateBookingRef() {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        const rand = String(Math.floor(1000 + Math.random() * 9000));
        return `TAE-${y}${m}${d}-${rand}`;
    }

    function getTodayIsoDate() {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    async function copyTextToClipboard(text) {
        if (navigator.clipboard && window.isSecureContext) {
            try {
                await navigator.clipboard.writeText(text);
                return true;
            } catch (_) {
                /* fallback below */
            }
        }
        try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand('copy');
            document.body.removeChild(ta);
            return ok;
        } catch (_) {
            return false;
        }
    }

    /* -------------------------------------------------------------------
     * SCROLL ANIMATIONS & STATS COUNT-UP
     * ------------------------------------------------------------------- */
    function setupScrollAnimations() {
        const revealElements = [
            ...$$('.section-header'),
            ...$$('.about-inner'),
            ...$$('.contact-inner'),
            ...$$('.gallery-toolbar'),
            ...$$('.highlights-grid'),
            ...$$('.clients-marquee-wrapper'),
            ...$$('.testimonials-shell'),
        ];

        revealElements.forEach((el) => el.classList.add('reveal'));

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('visible');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.02, rootMargin: '0px 0px -15px 0px' }
        );

        revealElements.forEach((el) => observer.observe(el));

        const cardObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const siblings = Array.from(entry.target.parentElement.children);
                        const idx = siblings.indexOf(entry.target);
                        setTimeout(() => entry.target.classList.add('visible'), idx * 70);
                        cardObserver.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.06, rootMargin: '0px 0px -20px 0px' }
        );

        [
            ...$$('.award-card'),
            ...$$('.service-card'),
            ...$$('.highlight-card'),
            ...$$('.project-folder'),
        ].forEach((card) => {
            card.classList.remove('visible');
            cardObserver.observe(card);
        });
    }

    function setupStatsCountUp() {
        const statNumbers = $$('.stat-number');
        if (!statNumbers.length) return;

        const targets = Array.from(statNumbers).map((el) => {
            const raw = el.textContent.trim();
            const num = parseInt(raw.replace(/[^0-9]/g, ''), 10) || 0;
            const suffix = raw.replace(/[0-9]/g, '').trim();
            return { el, num, suffix, started: false };
        });

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const target = targets.find((t) => t.el === entry.target);
                    if (!target || target.started) return;
                    target.started = true;
                    animateCount(target.el, target.num, target.suffix);
                    observer.unobserve(entry.target);
                });
            },
            { threshold: 0.5 }
        );

        statNumbers.forEach((el) => observer.observe(el));
    }

    function animateCount(el, target, suffix) {
        const duration = 1100;
        const start = performance.now();
        const step = (now) => {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.round(eased * target);
            el.textContent = current + suffix;
            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                el.textContent = target + suffix;
                el.classList.add('count-pulse');
                setTimeout(() => el.classList.remove('count-pulse'), 200);
            }
        };
        requestAnimationFrame(step);
    }

    /* -------------------------------------------------------------------
     * ERROR STATE
     * ------------------------------------------------------------------- */
    function showError(isTimeout = false) {
        if (DOM.galleryLoad) {
            const msg = isTimeout
                ? '⏱ Connection timed out. Please check your network and try again.'
                : '⚠ Could not load portfolio data. Please try again.';
            DOM.galleryLoad.innerHTML =
                `<p style="color: var(--color-accent); font-size: 1rem; margin-bottom: 0.75rem;">${msg}</p>` +
                `<button type="button" onclick="location.reload()" style="
                    background: var(--color-accent);
                    color: #000;
                    border: none;
                    padding: 0.6rem 1.4rem;
                    border-radius: 6px;
                    font-size: 0.9rem;
                    font-weight: 600;
                    cursor: pointer;
                    letter-spacing: 0.05em;
                ">Retry</button>`;
        }
    }

    /* -------------------------------------------------------------------
     * UTILITIES
     * ------------------------------------------------------------------- */
    function capitalize(str) {
        return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
    }

    function escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function updateFooterYear() {
        if (DOM.footerYear) {
            DOM.footerYear.textContent = new Date().getFullYear();
        }
    }
})();
