/**
 * VOWTRAIL API Abstraction Layer (Backend-Ready)
 * ------------------------------------------------------------
 * Designed so the frontend works standalone in Demo/Mock mode
 * and connects directly to your teammates' FastAPI + PostgreSQL
 * backend by toggling useLiveBackend or setting BASE_URL.
 */

(function (global) {
    "use strict";

    const STORAGE_KEYS = {
        CONFIG: "vowtrail_api_config",
        TOKEN: "vowtrail_auth_token",
        USER: "vowtrail_auth_user",
        PROJECTS: "vowtrail_projects_v1"
    };

    const DEFAULT_CONFIG = {
        BASE_URL: "http://localhost:8000",
        API_PREFIX: "/api/v1",
        USE_LIVE_BACKEND: false
    };

    function getConfig() {
        try {
            const raw = localStorage.getItem(STORAGE_KEYS.CONFIG);
            if (!raw) return { ...DEFAULT_CONFIG };
            return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
        } catch {
            return { ...DEFAULT_CONFIG };
        }
    }

    function setConfig(patch) {
        const next = { ...getConfig(), ...patch };
        localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(next));
        window.dispatchEvent(new CustomEvent("vowtrail:config-changed", { detail: next }));
        return next;
    }

    function getToken() {
        return localStorage.getItem(STORAGE_KEYS.TOKEN) || "";
    }

    function getSessionUser() {
        try {
            const raw = localStorage.getItem(STORAGE_KEYS.USER);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }

    async function request(path, options = {}) {
        const cfg = getConfig();
        const url = `${cfg.BASE_URL.replace(/\/+$/, "")}${cfg.API_PREFIX}${path}`;
        const headers = {
            "Content-Type": "application/json",
            ...(options.headers || {})
        };
        const token = getToken();
        if (token) {
            headers["Authorization"] = `Bearer ${token}`;
        }

        const res = await fetch(url, {
            ...options,
            headers
        });

        if (!res.ok) {
            let detail = `Request failed (${res.status})`;
            try {
                const body = await res.json();
                detail = body.detail || body.message || detail;
            } catch {
                // ignore parse error
            }
            throw new Error(detail);
        }

        if (res.status === 204) return null;
        return res.json();
    }

    async function testConnection() {
        const cfg = getConfig();
        const base = cfg.BASE_URL.replace(/\/+$/, "");
        const res = await fetch(`${base}/health`, { method: "GET" });
        if (!res.ok) throw new Error(`Health check returned ${res.status}`);
        return res.json();
    }

    /* ============================================================
       CLIENT-SIDE DEMO ENGINE (Used when USE_LIVE_BACKEND = false)
       Mirrors exact backend payload schemas
    ============================================================ */

    const SAMPLE_TEMPLATES = {
        website: {
            title: "Modern Website Redesign",
            clientName: "Apex Studio",
            rawRequest:
                "Build a modern website quickly. We need it to look professional on mobile and desktop, showcase our services, and include a contact form for new leads."
        },
        ecommerce: {
            title: "Boutique Storefront MVP",
            clientName: "Verdant Goods",
            rawRequest:
                "Hi team, we want an online store for 40 handmade skincare products with Stripe checkout and order tracking. Customers should be able to filter by skin type. Launch before the holiday campaign if possible."
        },
        saas: {
            title: "Client Portal & Analytics App",
            clientName: "PulseOps",
            rawRequest:
                "We need a dashboard where our clients log in, upload monthly CSV reports, and view interactive KPI charts. Role-based permissions are needed for admins and viewers. Let us know what else is required."
        }
    };

    function splitSentences(text) {
        return text
            .split(/(?<=[.!?])\s+|\n+/)
            .map((s) => s.trim())
            .filter(Boolean);
    }

    function runLocalPhraseToProof(title, clientName, rawRequest) {
        const text = (rawRequest || "").trim();
        const lower = text.toLowerCase();
        const sentences = splitSentences(text);

        const findQuote = (keywords) => {
            const match = sentences.find((s) =>
                keywords.some((kw) => s.toLowerCase().includes(kw))
            );
            return match || sentences[0] || text;
        };

        const requirements = [];
        let idCounter = 1;
        const nextId = (prefix) => `${prefix}-${idCounter++}`;

        // 1. Confirmed detections from text evidence
        if (/(website|site|landing|store|portal|dashboard|app)/i.test(lower)) {
            requirements.push({
                id: nextId("req"),
                title: "Core Web Deliverable",
                status: "confirmed",
                description: "Primary web application or website deliverable requested.",
                proofQuote: findQuote(["website", "site", "store", "portal", "dashboard", "app"]),
                impactArea: "Architecture & Hosting"
            });
        }

        if (/(mobile|responsive|desktop)/i.test(lower)) {
            requirements.push({
                id: nextId("req"),
                title: "Responsive Mobile & Desktop UI",
                status: "confirmed",
                description: "Layout must adapt cleanly across desktop and mobile viewports.",
                proofQuote: findQuote(["mobile", "desktop", "responsive"]),
                impactArea: "UI/UX & QA"
            });
        }

        if (/(contact|form|lead)/i.test(lower)) {
            requirements.push({
                id: nextId("req"),
                title: "Lead Capture Contact Form",
                status: "confirmed",
                description: "Visitors can submit inquiries through a contact form.",
                proofQuote: findQuote(["contact", "form", "lead"]),
                impactArea: "Backend Form Handler"
            });
        }

        if (/(stripe|checkout|payment|order|store|product)/i.test(lower)) {
            requirements.push({
                id: nextId("req"),
                title: "Product Catalog & Checkout",
                status: "confirmed",
                description: "Product listing with online payment checkout flow.",
                proofQuote: findQuote(["stripe", "checkout", "product", "store", "order"]),
                impactArea: "Payments & Security"
            });
        }

        if (/(login|log in|auth|role|admin|permission)/i.test(lower)) {
            requirements.push({
                id: nextId("req"),
                title: "Authentication & Role Access",
                status: "confirmed",
                description: "User sign-in with role-based permissions.",
                proofQuote: findQuote(["log in", "login", "role", "admin", "permission"]),
                impactArea: "Auth & Database"
            });
        }

        if (/(csv|upload|chart|kpi|analytics|report)/i.test(lower)) {
            requirements.push({
                id: nextId("req"),
                title: "Data Upload & KPI Visualization",
                status: "confirmed",
                description: "Import structured data and display visual KPI metrics.",
                proofQuote: findQuote(["csv", "upload", "chart", "kpi", "report"]),
                impactArea: "Data Pipeline & UI"
            });
        }

        if (requirements.length === 0 && sentences.length > 0) {
            requirements.push({
                id: nextId("req"),
                title: "Initial Project Objective",
                status: "confirmed",
                description: "High-level product direction provided by client.",
                proofQuote: sentences[0],
                impactArea: "Project Scope"
            });
        }

        // 2. Unclear detections
        if (/(modern|professional|clean|nice|good)/i.test(lower)) {
            requirements.push({
                id: nextId("req"),
                title: "Visual Style & Brand Direction",
                status: "unclear",
                description: "\"Modern\" or \"professional\" is subjective without brand colors, typography, or reference sites.",
                proofQuote: findQuote(["modern", "professional", "clean", "nice"]),
                impactArea: "Design System & Revisions"
            });
        }

        if (/(quickly|fast|asap|soon|holiday|before)/i.test(lower)) {
            requirements.push({
                id: nextId("req"),
                title: "Target Launch Timeline",
                status: "unclear",
                description: "Urgency is mentioned without an exact calendar date or milestone deadline.",
                proofQuote: findQuote(["quickly", "fast", "asap", "soon", "holiday", "before"]),
                impactArea: "Sprint Plan & Cost"
            });
        }

        if (/(service|showcase|filter|tracking|dashboard)/i.test(lower)) {
            requirements.push({
                id: nextId("req"),
                title: "Depth of Interactive Features",
                status: "unclear",
                description: "Feature scope could range from static views to dynamic CMS/database-driven workflows.",
                proofQuote: findQuote(["service", "showcase", "filter", "tracking", "dashboard"]),
                impactArea: "Backend Complexity"
            });
        }

        // 3. Missing critical project decisions
        const missingChecks = [
            {
                regex: /(page|pages|home|about|pricing|faq|5 page|3 page)/i,
                title: "Number of Pages & Sitemap",
                description: "Exact page count and navigation hierarchy were never mentioned.",
                impactArea: "Design & Dev Effort"
            },
            {
                regex: /(copy|content|photo|image|assets|write|provide text)/i,
                title: "Content & Media Responsibility",
                description: "Not specified whether client or developer supplies copywriting, logos, and images.",
                impactArea: "Timeline & Copywriting"
            },
            {
                regex: /(done|acceptance|criteria|test|handover|hosting|domain)/i,
                title: "Definition of Done & Hosting",
                description: "Completion criteria, deployment environment, and post-launch handover are missing.",
                impactArea: "Deployment & Sign-off"
            }
        ];

        missingChecks.forEach((chk) => {
            if (!chk.regex.test(lower)) {
                requirements.push({
                    id: nextId("req"),
                    title: chk.title,
                    status: "missing",
                    description: chk.description,
                    proofQuote: null,
                    impactArea: chk.impactArea
                });
            }
        });

        // Build Decision-Ripple & Scenario Comparison items from unclear + missing
        const gapItems = requirements.filter((r) => r.status !== "confirmed");
        const ripples = gapItems.map((gap, idx) => {
            const isTimeline = gap.title.toLowerCase().includes("timeline");
            const isPages = gap.title.toLowerCase().includes("page");
            const isContent = gap.title.toLowerCase().includes("content");

            let affected = ["UI Layout", "Developer Effort", "Delivery Date"];
            let options = [
                {
                    id: `${gap.id}-opt-a`,
                    label: "Lean MVP",
                    effort: "Low (3–5 days)",
                    summary: "Fastest path with minimal custom scope.",
                    deliverables: ["Core essential views", "Standard template styling", "Single review round"]
                },
                {
                    id: `${gap.id}-opt-b`,
                    label: "Standard Growth",
                    effort: "Medium (1–2 weeks)",
                    summary: "Balanced production setup for growing teams.",
                    deliverables: ["Custom brand styling", "CMS / editable sections", "2 revision rounds"]
                },
                {
                    id: `${gap.id}-opt-c`,
                    label: "Full Custom",
                    effort: "High (3–4 weeks)",
                    summary: "Tailored architecture with full automation.",
                    deliverables: ["Bespoke components", "Integrations & analytics", "Dedicated QA pass"]
                }
            ];

            if (isPages) {
                affected = ["Navigation & IA", "Page Templates", "QA Testing"];
                options = [
                    {
                        id: `${gap.id}-opt-a`,
                        label: "Single Landing Page",
                        effort: "Low (3–4 days)",
                        summary: "Focused 1-page scroll flow with CTA & form.",
                        deliverables: ["Hero, Services, Testimonials, Contact", "Fast launch"]
                    },
                    {
                        id: `${gap.id}-opt-b`,
                        label: "5-Page Business Site",
                        effort: "Medium (1–2 weeks)",
                        summary: "Home, About, Services, Case Studies, Contact.",
                        deliverables: ["5 distinct layouts", "Reusable header/footer", "SEO metadata"]
                    },
                    {
                        id: `${gap.id}-opt-c`,
                        label: "Multi-Section + CMS",
                        effort: "High (2–3 weeks)",
                        summary: "5+ core pages plus dynamic blog/service CMS.",
                        deliverables: ["Dynamic collection templates", "Admin CMS editing", "Search & filters"]
                    }
                ];
            } else if (isContent) {
                affected = ["Copywriting Schedule", "Visual Assets", "Launch Readiness"];
                options = [
                    {
                        id: `${gap.id}-opt-a`,
                        label: "Client Supplies All Copy",
                        effort: "Low (0 dev days)",
                        summary: "Client delivers final text & photos before build.",
                        deliverables: ["Shared content checklist", "48h asset handoff"]
                    },
                    {
                        id: `${gap.id}-opt-b`,
                        label: "AI Draft + Client Review",
                        effort: "Medium (+2 days)",
                        summary: "Developer drafts placeholder copy for client approval.",
                        deliverables: ["Drafted page headlines & CTAs", "Stock/SVG asset pack"]
                    },
                    {
                        id: `${gap.id}-opt-c`,
                        label: "Full Copy & Brand Pack",
                        effort: "High (+5 days)",
                        summary: "Dedicated copywriting and custom graphic creation.",
                        deliverables: ["Conversion copywriting", "Custom illustrations & icons"]
                    }
                ];
            } else if (isTimeline) {
                affected = ["Sprint Capacity", "Feature Cutoffs", "Review Turnaround"];
                options = [
                    {
                        id: `${gap.id}-opt-a`,
                        label: "7-Day Express Launch",
                        effort: "High Urgency",
                        summary: "Scope locked strictly to MVP essentials.",
                        deliverables: ["Daily check-ins", "Pre-built UI kit", "Launch Day 7"]
                    },
                    {
                        id: `${gap.id}-opt-b`,
                        label: "2-Week Standard Sprint",
                        effort: "Balanced",
                        summary: "Time for structured review and QA.",
                        deliverables: ["Week 1 prototype", "Week 2 polish & deploy"]
                    },
                    {
                        id: `${gap.id}-opt-c`,
                        label: "Phased 4-Week Rollout",
                        effort: "Flexible",
                        summary: "Phase 1 live in Week 2; advanced features Week 4.",
                        deliverables: ["2 milestone releases", "User feedback loop"]
                    }
                ];
            }

            return {
                id: `rip-${idx + 1}`,
                gapId: gap.id,
                gapTitle: gap.title,
                gapStatus: gap.status,
                summary: gap.description,
                affectedNodes: affected,
                selectedOptionId: null,
                options
            };
        });

        // Build prioritised client questions
        const questions = gapItems.map((gap, idx) => ({
            id: `q-${idx + 1}`,
            gapId: gap.id,
            priority: gap.status === "missing" ? "High" : "Medium",
            question: buildQuestionText(gap.title),
            impactNote: `Impacts: ${gap.impactArea}`,
            answer: ""
        }));

        const checklist = buildInitialChecklist(requirements);
        const clarityScore = calculateClarity(requirements, ripples, questions);

        return {
            title: title || "Untitled Project",
            clientName: clientName || "Client",
            rawRequest: text,
            clarityScore,
            baselineLocked: false,
            lockedAt: null,
            requirements,
            ripples,
            questions,
            brief: {
                summary: `Project brief for ${clientName || "the client"}: ${title || "Web Project"}. Derived from ${requirements.filter((r) => r.status === "confirmed").length} evidence-backed requirements and ${gapItems.length} tracked clarification items.`,
                deadline: "Pending client confirmation",
                definitionOfDone:
                    "All confirmed features pass responsive desktop/mobile QA, client approves staging link, and production deployment is verified.",
                checklist
            },
            scopeChanges: []
        };
    }

    function buildQuestionText(gapTitle) {
        const lower = gapTitle.toLowerCase();
        if (lower.includes("page")) return "How many pages do you need at launch (e.g., 1 landing page vs. 5-page site)?";
        if (lower.includes("content")) return "Who will provide the final written text, logo, and product/service images?";
        if (lower.includes("timeline")) return "What is your exact target launch date, and are there hard event deadlines?";
        if (lower.includes("visual")) return "Can you share 2–3 reference websites or brand colors you want us to follow?";
        if (lower.includes("done") || lower.includes("hosting")) return "Where should the site be hosted, and what defines final sign-off for you?";
        return `Please clarify the exact expectations for "${gapTitle}".`;
    }

    function buildInitialChecklist(requirements) {
        const items = requirements
            .filter((r) => r.status === "confirmed")
            .map((r, i) => ({
                id: `chk-${i + 1}`,
                text: `Implement ${r.title}`,
                done: false
            }));
        items.push({ id: `chk-qa`, text: "Responsive desktop & mobile QA pass", done: false });
        items.push({ id: `chk-deploy`, text: "Deploy to production & client handover", done: false });
        return items;
    }

    function calculateClarity(requirements, ripples, questions) {
        if (!requirements.length) return 0;
        const confirmed = requirements.filter((r) => r.status === "confirmed").length;
        const resolvedRipples = ripples.filter((r) => Boolean(r.selectedOptionId)).length;
        const answeredQs = questions.filter((q) => (q.answer || "").trim().length > 0).length;

        const totalUnits = requirements.length + ripples.length + questions.length;
        const resolvedUnits = confirmed + resolvedRipples + answeredQs;
        const pct = Math.round((resolvedUnits / Math.max(totalUnits, 1)) * 100);
        return Math.min(100, Math.max(25, pct));
    }

    function seedInitialProjects() {
        const existing = localStorage.getItem(STORAGE_KEYS.PROJECTS);
        if (existing) {
            try {
                const parsed = JSON.parse(existing);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            } catch {
                // reseed
            }
        }

        const p1 = {
            id: "proj-101",
            updatedAt: new Date().toISOString(),
            ...runLocalPhraseToProof(
                "Website Development",
                "Apex Studio",
                SAMPLE_TEMPLATES.website.rawRequest
            )
        };
        // Pre-resolve one item on demo project so dashboard shows realistic variety
        if (p1.ripples[0]) {
            p1.ripples[0].selectedOptionId = p1.ripples[0].options[1].id;
        }
        p1.clarityScore = calculateClarity(p1.requirements, p1.ripples, p1.questions);

        const p2 = {
            id: "proj-102",
            updatedAt: new Date(Date.now() - 86400000).toISOString(),
            ...runLocalPhraseToProof(
                "Boutique Storefront MVP",
                "Verdant Goods",
                SAMPLE_TEMPLATES.ecommerce.rawRequest
            )
        };
        p2.ripples.forEach((r) => {
            r.selectedOptionId = r.options[1].id;
        });
        p2.questions.forEach((q) => {
            q.answer = "Confirmed during discovery call with client.";
        });
        p2.clarityScore = 100;
        p2.baselineLocked = true;
        p2.lockedAt = new Date(Date.now() - 3600000).toISOString();

        const seeded = [p1, p2];
        localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(seeded));
        return seeded;
    }

    function loadProjectsLocal() {
        return seedInitialProjects();
    }

    function saveProjectsLocal(projects) {
        localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
    }

    function findProjectLocal(id) {
        const list = loadProjectsLocal();
        return list.find((p) => p.id === id) || null;
    }

    function upsertProjectLocal(project) {
        const list = loadProjectsLocal();
        const idx = list.findIndex((p) => p.id === project.id);
        const updated = { ...project, updatedAt: new Date().toISOString() };
        if (idx >= 0) {
            list[idx] = updated;
        } else {
            list.unshift(updated);
        }
        saveProjectsLocal(list);
        return updated;
    }

    /* ============================================================
       PUBLIC API SURFACE
    ============================================================ */

    const API = {
        getConfig,
        setConfig,
        testConnection,
        SAMPLE_TEMPLATES,

        auth: {
            getSession: getSessionUser,

            async login({ email, password }) {
                if (getConfig().USE_LIVE_BACKEND) {
                    const data = await request("/auth/login", {
                        method: "POST",
                        body: JSON.stringify({ email, password })
                    });
                    if (data.access_token) localStorage.setItem(STORAGE_KEYS.TOKEN, data.access_token);
                    if (data.user) localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(data.user));
                    return data;
                }
                const user = {
                    id: "user-demo-1",
                    name: email.split("@")[0] || "Freelancer",
                    email,
                    role: "Freelancer / Team"
                };
                localStorage.setItem(STORAGE_KEYS.TOKEN, "demo-jwt-token");
                localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
                return { access_token: "demo-jwt-token", user };
            },

            async register({ name, email, password, role }) {
                if (getConfig().USE_LIVE_BACKEND) {
                    const data = await request("/auth/register", {
                        method: "POST",
                        body: JSON.stringify({ name, email, password, role })
                    });
                    if (data.access_token) localStorage.setItem(STORAGE_KEYS.TOKEN, data.access_token);
                    if (data.user) localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(data.user));
                    return data;
                }
                const user = { id: `user-${Date.now()}`, name, email, role: role || "Developer" };
                localStorage.setItem(STORAGE_KEYS.TOKEN, "demo-jwt-token");
                localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
                return { access_token: "demo-jwt-token", user };
            },

            logout() {
                localStorage.removeItem(STORAGE_KEYS.TOKEN);
                localStorage.removeItem(STORAGE_KEYS.USER);
            }
        },

        projects: {
            async list() {
                if (getConfig().USE_LIVE_BACKEND) {
                    return request("/projects", { method: "GET" });
                }
                return loadProjectsLocal();
            },

            async get(projectId) {
                if (getConfig().USE_LIVE_BACKEND) {
                    return request(`/projects/${encodeURIComponent(projectId)}`, { method: "GET" });
                }
                return findProjectLocal(projectId);
            },

            async create({ title, clientName, rawRequest }) {
                if (getConfig().USE_LIVE_BACKEND) {
                    return request("/projects", {
                        method: "POST",
                        body: JSON.stringify({ title, clientName, rawRequest })
                    });
                }
                const id = `proj-${Date.now()}`;
                const analyzed = runLocalPhraseToProof(title, clientName, rawRequest);
                return upsertProjectLocal({ id, ...analyzed });
            },

            async remove(projectId) {
                if (getConfig().USE_LIVE_BACKEND) {
                    return request(`/projects/${encodeURIComponent(projectId)}`, { method: "DELETE" });
                }
                const list = loadProjectsLocal().filter((p) => p.id !== projectId);
                saveProjectsLocal(list);
                return true;
            }
        },

        analysis: {
            async analyze(projectId, { title, clientName, rawRequest }) {
                if (getConfig().USE_LIVE_BACKEND) {
                    return request(`/projects/${encodeURIComponent(projectId)}/analyze`, {
                        method: "POST",
                        body: JSON.stringify({ title, clientName, rawRequest })
                    });
                }
                const analyzed = runLocalPhraseToProof(title, clientName, rawRequest);
                const id = projectId || `proj-${Date.now()}`;
                return upsertProjectLocal({ id, ...analyzed });
            },

            async selectScenario(projectId, rippleId, optionId) {
                if (getConfig().USE_LIVE_BACKEND) {
                    return request(
                        `/projects/${encodeURIComponent(projectId)}/scenarios/${encodeURIComponent(rippleId)}`,
                        {
                            method: "PATCH",
                            body: JSON.stringify({ selectedOptionId: optionId })
                        }
                    );
                }
                const project = findProjectLocal(projectId);
                if (!project) throw new Error("Project not found");
                const ripple = project.ripples.find((r) => r.id === rippleId);
                if (ripple) {
                    ripple.selectedOptionId = optionId;
                    const chosen = ripple.options.find((o) => o.id === optionId);
                    if (chosen && !project.brief.checklist.some((c) => c.id === `chk-${ripple.id}`)) {
                        project.brief.checklist.push({
                            id: `chk-${ripple.id}`,
                            text: `${ripple.gapTitle}: ${chosen.label} (${chosen.effort})`,
                            done: false
                        });
                    } else if (chosen) {
                        const existingChk = project.brief.checklist.find((c) => c.id === `chk-${ripple.id}`);
                        if (existingChk) {
                            existingChk.text = `${ripple.gapTitle}: ${chosen.label} (${chosen.effort})`;
                        }
                    }
                }
                project.clarityScore = calculateClarity(
                    project.requirements,
                    project.ripples,
                    project.questions
                );
                return upsertProjectLocal(project);
            },

            async answerQuestion(projectId, questionId, answer) {
                if (getConfig().USE_LIVE_BACKEND) {
                    return request(
                        `/projects/${encodeURIComponent(projectId)}/questions/${encodeURIComponent(questionId)}`,
                        {
                            method: "PATCH",
                            body: JSON.stringify({ answer })
                        }
                    );
                }
                const project = findProjectLocal(projectId);
                if (!project) throw new Error("Project not found");
                const q = project.questions.find((item) => item.id === questionId);
                if (q) q.answer = answer;
                project.clarityScore = calculateClarity(
                    project.requirements,
                    project.ripples,
                    project.questions
                );
                return upsertProjectLocal(project);
            }
        },

        brief: {
            async save(projectId, briefPatch) {
                if (getConfig().USE_LIVE_BACKEND) {
                    return request(`/projects/${encodeURIComponent(projectId)}/brief`, {
                        method: "PUT",
                        body: JSON.stringify(briefPatch)
                    });
                }
                const project = findProjectLocal(projectId);
                if (!project) throw new Error("Project not found");
                project.brief = { ...project.brief, ...briefPatch };
                return upsertProjectLocal(project);
            },

            async approveBaseline(projectId) {
                if (getConfig().USE_LIVE_BACKEND) {
                    return request(`/projects/${encodeURIComponent(projectId)}/approve`, {
                        method: "POST"
                    });
                }
                const project = findProjectLocal(projectId);
                if (!project) throw new Error("Project not found");
                project.baselineLocked = true;
                project.lockedAt = new Date().toISOString();
                return upsertProjectLocal(project);
            }
        },

        scope: {
            async checkChange(projectId, message) {
                if (getConfig().USE_LIVE_BACKEND) {
                    return request(`/projects/${encodeURIComponent(projectId)}/scope-check`, {
                        method: "POST",
                        body: JSON.stringify({ message })
                    });
                }
                const project = findProjectLocal(projectId);
                if (!project) throw new Error("Project not found");

                const lower = message.toLowerCase();
                const detectedAdditions = [];
                if (/(mobile app|ios|android)/i.test(lower)) detectedAdditions.push("Native Mobile Application");
                if (/(marketplace|multi-vendor|vendor)/i.test(lower)) detectedAdditions.push("Multi-Vendor Marketplace");
                if (/(payment|stripe|subscription|billing)/i.test(lower)) detectedAdditions.push("Billing & Payments Module");
                if (/(ai|chatbot|recommendation)/i.test(lower)) detectedAdditions.push("AI Assistant / Recommendations");
                if (/(admin|analytics|dashboard)/i.test(lower)) detectedAdditions.push("Admin Reporting Dashboard");
                if (detectedAdditions.length === 0) {
                    detectedAdditions.push("New Unscoped Feature Request");
                }

                const entry = {
                    id: `chg-${Date.now()}`,
                    message,
                    detectedAdditions,
                    rippleImpact: [
                        "Requires baseline revision",
                        `Estimated +${detectedAdditions.length * 4} dev days`,
                        "Affects QA & launch timeline"
                    ],
                    status: "Out-of-Scope Flagged",
                    createdAt: new Date().toISOString()
                };
                project.scopeChanges = [entry, ...(project.scopeChanges || [])];
                return upsertProjectLocal(project);
            },

            async updateChangeStatus(projectId, changeId, status) {
                if (getConfig().USE_LIVE_BACKEND) {
                    return request(
                        `/projects/${encodeURIComponent(projectId)}/scope-check/${encodeURIComponent(changeId)}`,
                        {
                            method: "PATCH",
                            body: JSON.stringify({ status })
                        }
                    );
                }
                const project = findProjectLocal(projectId);
                if (!project) throw new Error("Project not found");
                const chg = (project.scopeChanges || []).find((c) => c.id === changeId);
                if (chg) {
                    chg.status = status;
                    if (status === "Accepted into Scope") {
                        chg.detectedAdditions.forEach((feat, i) => {
                            project.brief.checklist.push({
                                id: `chk-chg-${changeId}-${i}`,
                                text: `[Scope Add-on] ${feat}`,
                                done: false
                            });
                        });
                    }
                }
                return upsertProjectLocal(project);
            }
        }
    };

    global.VowtrailAPI = API;
})(window);
