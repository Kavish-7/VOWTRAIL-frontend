/**
 * VOWTRAIL Workspace & Analysis Pipeline Controller
 */

(function () {
    "use strict";

    const state = {
        project: null,
        reqFilter: "all",
        selectedReqId: null,
        selectedRippleId: null
    };

    function escapeHtml(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function switchTab(tabName) {
        document.querySelectorAll("[data-ws-tab]").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.wsTab === tabName);
        });
        document.querySelectorAll(".ws-panel").forEach((panel) => {
            panel.classList.toggle("active", panel.id === `panel-${tabName}`);
        });
    }

    function updateHeaderAndCounts() {
        const p = state.project;
        if (!p) return;

        document.getElementById("ws-project-title").textContent = p.title || "Untitled Project";
        document.getElementById("ws-project-client").textContent = `Client: ${p.clientName || "Client"} · ID: ${p.id}`;

        const statusBadge = document.getElementById("ws-status-badge");
        if (p.baselineLocked) {
            statusBadge.className = "badge badge-locked";
            statusBadge.textContent = "Baseline Locked";
        } else {
            statusBadge.className = "badge badge-unclear";
            statusBadge.textContent = "Clarifying";
        }

        const score = p.clarityScore || 0;
        document.getElementById("ws-clarity-pct").textContent = `${score}%`;
        document.getElementById("ws-clarity-fill").style.width = `${score}%`;
        document.getElementById("ws-clarity-note").textContent =
            score >= 90
                ? "Ready to lock project baseline"
                : "Resolve scenarios & questions to increase clarity";

        const reqs = p.requirements || [];
        const ripples = p.ripples || [];
        const qs = p.questions || [];
        const checklist = (p.brief && p.brief.checklist) || [];
        const scope = p.scopeChanges || [];

        document.getElementById("tab-count-reqs").textContent = reqs.length;
        document.getElementById("tab-count-ripples").textContent = ripples.length;
        document.getElementById("tab-count-questions").textContent = qs.length;
        document.getElementById("tab-count-brief").textContent = checklist.length;
        document.getElementById("tab-count-scope").textContent = scope.length;

        document.getElementById("cnt-all").textContent = reqs.length;
        document.getElementById("cnt-confirmed").textContent = reqs.filter((r) => r.status === "confirmed").length;
        document.getElementById("cnt-unclear").textContent = reqs.filter((r) => r.status === "unclear").length;
        document.getElementById("cnt-missing").textContent = reqs.filter((r) => r.status === "missing").length;
    }

    function renderProofTranscript() {
        const p = state.project;
        const wrap = document.getElementById("proof-transcript-wrap");
        const box = document.getElementById("proof-transcript");
        if (!p || !p.rawRequest) {
            wrap.style.display = "none";
            return;
        }
        wrap.style.display = "block";

        let html = escapeHtml(p.rawRequest);
        const reqsWithQuotes = (p.requirements || []).filter((r) => r.proofQuote);
        const usedQuotes = new Set();

        reqsWithQuotes.forEach((r) => {
            const safeQuote = escapeHtml(r.proofQuote);
            if (!safeQuote || usedQuotes.has(safeQuote)) return;
            usedQuotes.add(safeQuote);

            const isSelected = state.selectedReqId === r.id;
            const cls = `proof-span ${r.status}${isSelected ? " active-highlight" : ""}`;
            html = html.replace(
                safeQuote,
                `<span class="${cls}" data-quote-req="${escapeHtml(r.id)}" title="${escapeHtml(r.title)}">${safeQuote}</span>`
            );
        });

        box.innerHTML = html;
    }

    function renderRequirements() {
        const p = state.project;
        const listEl = document.getElementById("requirements-list");
        if (!p || !(p.requirements || []).length) {
            listEl.innerHTML = `<div class="empty-state"><p>Submit a client request on the left to extract Confirmed, Unclear, and Missing requirements.</p></div>`;
            return;
        }

        const filtered = p.requirements.filter((r) =>
            state.reqFilter === "all" ? true : r.status === state.reqFilter
        );

        if (filtered.length === 0) {
            listEl.innerHTML = `<div class="empty-state"><p>No requirements in this category.</p></div>`;
            return;
        }

        listEl.innerHTML = filtered
            .map((r) => {
                const badgeCls =
                    r.status === "confirmed"
                        ? "badge-confirmed"
                        : r.status === "unclear"
                        ? "badge-unclear"
                        : "badge-missing";
                const badgeText =
                    r.status === "confirmed" ? "✓ Confirmed" : r.status === "unclear" ? "! Unclear" : "✕ Missing";

                return `
                    <div class="req-item ${state.selectedReqId === r.id ? "selected" : ""}" data-req-id="${escapeHtml(r.id)}">
                        <div class="req-item-head">
                            <h4>${escapeHtml(r.title)}</h4>
                            <span class="badge ${badgeCls}">${badgeText}</span>
                        </div>
                        <p>${escapeHtml(r.description)}</p>
                        ${
                            r.proofQuote
                                ? `<div class="proof-quote"><strong>Proof Quote:</strong> "${escapeHtml(r.proofQuote)}"</div>`
                                : `<div class="proof-quote missing-quote"><strong>No supporting sentence found</strong> in client request · Impacts: ${escapeHtml(r.impactArea)}</div>`
                        }
                    </div>
                `;
            })
            .join("");
    }

    function renderRipplesAndScenarios() {
        const p = state.project;
        const canvas = document.getElementById("ripple-canvas");
        const scenariosGrid = document.getElementById("scenarios-grid");

        if (!p || !(p.ripples || []).length) {
            canvas.innerHTML = `<div class="empty-state"><p>No decision gaps detected yet. Analyze a request first.</p></div>`;
            scenariosGrid.innerHTML = `<div class="empty-state" style="grid-column:1 / -1;"><p>Analyze a request to compare practical options.</p></div>`;
            return;
        }

        if (!state.selectedRippleId || !p.ripples.some((r) => r.id === state.selectedRippleId)) {
            state.selectedRippleId = p.ripples[0].id;
        }

        canvas.innerHTML = p.ripples
            .map((rip) => {
                const active = rip.id === state.selectedRippleId;
                const srcCls = rip.gapStatus === "missing" ? "source-missing" : "source-gap";
                const resolved = Boolean(rip.selectedOptionId);

                return `
                    <div class="ripple-flow-row">
                        <div class="ripple-node ${srcCls} ${active ? "active" : ""}" data-ripple-id="${escapeHtml(rip.id)}">
                            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
                                <strong style="font-size:13px;color:#12372a;">${escapeHtml(rip.gapTitle)}</strong>
                                ${
                                    resolved
                                        ? `<span class="badge badge-confirmed">Resolved</span>`
                                        : `<span class="badge ${rip.gapStatus === "missing" ? "badge-missing" : "badge-unclear"}">${escapeHtml(rip.gapStatus)}</span>`
                                }
                            </div>
                            <span style="font-size:11px;color:#64746c;">Click to inspect options</span>
                        </div>

                        <div class="ripple-arrow">→</div>

                        <div class="ripple-targets">
                            ${rip.affectedNodes
                                .map((node) => `<span class="ripple-tag">${escapeHtml(node)}</span>`)
                                .join("")}
                        </div>
                    </div>
                `;
            })
            .join("");

        const activeRipple = p.ripples.find((r) => r.id === state.selectedRippleId) || p.ripples[0];
        document.getElementById("ripple-inspector-title").textContent = activeRipple.gapTitle;
        document.getElementById("ripple-inspector-desc").textContent = activeRipple.summary;
        document.getElementById("ripple-inspector-tags").innerHTML = activeRipple.affectedNodes
            .map((n) => `<span class="badge badge-neutral">Impacts: ${escapeHtml(n)}</span>`)
            .join("");

        const chosenOpt = activeRipple.options.find((o) => o.id === activeRipple.selectedOptionId);
        document.getElementById("ripple-selected-summary").innerHTML = chosenOpt
            ? `<strong>Selected Scenario:</strong> ${escapeHtml(chosenOpt.label)} (${escapeHtml(chosenOpt.effort)}) — ${escapeHtml(chosenOpt.summary)}`
            : `<strong>Pending Decision:</strong> Choose one of the ${activeRipple.options.length} scenarios below to resolve this gap.`;

        document.getElementById("scenario-heading").textContent = `Options for: ${activeRipple.gapTitle}`;
        scenariosGrid.innerHTML = activeRipple.options
            .map((opt) => {
                const selected = activeRipple.selectedOptionId === opt.id;
                return `
                    <div class="scenario-card ${selected ? "selected" : ""}" data-select-option="${escapeHtml(opt.id)}">
                        <div>
                            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                                <h4>${escapeHtml(opt.label)}</h4>
                                ${selected ? `<span class="badge badge-confirmed">✓ Chosen</span>` : ""}
                            </div>
                            <div class="scenario-meta" style="margin-bottom:10px;">
                                <span class="badge badge-neutral">Effort: ${escapeHtml(opt.effort)}</span>
                            </div>
                            <p style="font-size:13px;color:#64746c;line-height:1.5;margin-bottom:10px;">
                                ${escapeHtml(opt.summary)}
                            </p>
                            <ul class="scenario-list">
                                ${opt.deliverables.map((d) => `<li>${escapeHtml(d)}</li>`).join("")}
                            </ul>
                        </div>
                        <button type="button" class="btn ${selected ? "btn-primary" : "btn-secondary"} btn-sm" style="width:100%;">
                            ${selected ? "Selected Option" : "Select This Option"}
                        </button>
                    </div>
                `;
            })
            .join("");
    }

    function renderQuestions() {
        const p = state.project;
        const container = document.getElementById("questions-list");
        if (!p || !(p.questions || []).length) {
            container.innerHTML = `<div class="empty-state"><p>No clarification questions generated yet.</p></div>`;
            return;
        }

        container.innerHTML = p.questions
            .map((q, idx) => {
                const answered = (q.answer || "").trim().length > 0;
                const prioBadge = q.priority === "High" ? "badge-missing" : "badge-unclear";
                return `
                    <div class="question-card">
                        <div class="question-head">
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                <span class="badge ${prioBadge}">${escapeHtml(q.priority)} Priority</span>
                                <span style="font-size:12px;color:#64746c;">${escapeHtml(q.impactNote)}</span>
                            </div>
                            ${
                                answered
                                    ? `<span class="badge badge-confirmed">✓ Answered</span>`
                                    : `<span class="badge badge-neutral">Awaiting Client</span>`
                            }
                        </div>
                        <h4 style="font-size:15px;color:#12372a;margin-bottom:10px;">
                            Q${idx + 1}. ${escapeHtml(q.question)}
                        </h4>
                        <div style="display:flex;gap:10px;align-items:center;">
                            <input
                                type="text"
                                class="form-control"
                                data-question-input="${escapeHtml(q.id)}"
                                value="${escapeHtml(q.answer || "")}"
                                placeholder="Type client's answer or decision..."
                            >
                            <button type="button" class="btn btn-soft btn-sm" data-save-question="${escapeHtml(q.id)}">
                                Save
                            </button>
                        </div>
                    </div>
                `;
            })
            .join("");
    }

    function renderBrief() {
        const p = state.project;
        if (!p || !p.brief) return;

        document.getElementById("brief-summary").value = p.brief.summary || "";
        document.getElementById("brief-deadline").value = p.brief.deadline || "";
        document.getElementById("brief-dod").value = p.brief.definitionOfDone || "";

        const banner = document.getElementById("baseline-banner");
        const approveBtn = document.getElementById("btn-approve-baseline");
        if (p.baselineLocked) {
            banner.classList.add("locked");
            document.getElementById("baseline-title").textContent = "Scope Baseline Locked";
            document.getElementById("baseline-sub").textContent =
                "Baseline approved. Any new client requests should now be checked in the Scope Monitor tab.";
            approveBtn.textContent = "✓ Baseline Locked";
            approveBtn.disabled = true;
        } else {
            banner.classList.remove("locked");
            document.getElementById("baseline-title").textContent = "Scope Baseline Ready for Review";
            document.getElementById("baseline-sub").textContent =
                "Finalize the brief and deliverables below, then approve & lock the baseline to enable Scope Change Monitoring.";
            approveBtn.textContent = "Approve & Lock Baseline";
            approveBtn.disabled = false;
        }

        const list = document.getElementById("brief-checklist");
        const items = p.brief.checklist || [];
        if (items.length === 0) {
            list.innerHTML = `<div class="empty-state"><p>No deliverable items yet.</p></div>`;
            return;
        }

        list.innerHTML = items
            .map(
                (item) => `
                <div class="checklist-item ${item.done ? "checked" : ""}">
                    <label>
                        <input type="checkbox" data-toggle-chk="${escapeHtml(item.id)}" ${item.done ? "checked" : ""}>
                        <span>${escapeHtml(item.text)}</span>
                    </label>
                    <button type="button" class="modal-close" style="font-size:16px;" data-remove-chk="${escapeHtml(item.id)}" title="Remove">&times;</button>
                </div>
            `
            )
            .join("");
    }

    function renderScopeMonitor() {
        const p = state.project;
        const container = document.getElementById("scope-alerts-list");
        if (!p || !(p.scopeChanges || []).length) {
            container.innerHTML = `<div class="empty-state"><p>No post-baseline change requests checked yet.</p></div>`;
            return;
        }

        container.innerHTML = p.scopeChanges
            .map((chg) => {
                const isAccepted = chg.status === "Accepted into Scope";
                return `
                    <div class="scope-alert">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
                            <span class="badge ${isAccepted ? "badge-confirmed" : "badge-missing"}">${escapeHtml(chg.status)}</span>
                            <span style="font-size:11px;color:#64746c;">${new Date(chg.createdAt).toLocaleString()}</span>
                        </div>
                        <p style="font-size:13px;color:#12372a;margin-bottom:10px;">
                            <strong>Client Request:</strong> "${escapeHtml(chg.message)}"
                        </p>
                        <div style="margin-bottom:10px;">
                            <strong style="font-size:12px;color:#7f1d1d;">Detected New Additions:</strong>
                            <div class="ripple-targets" style="margin-top:6px;">
                                ${chg.detectedAdditions.map((a) => `<span class="badge badge-missing">+ ${escapeHtml(a)}</span>`).join("")}
                            </div>
                        </div>
                        <div style="margin-bottom:12px;">
                            <strong style="font-size:12px;color:#12372a;">Decision-Ripple Impact:</strong>
                            <ul class="scenario-list" style="margin-top:4px;">
                                ${chg.rippleImpact.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}
                            </ul>
                        </div>
                        ${
                            !isAccepted
                                ? `<button type="button" class="btn btn-soft btn-sm" data-accept-scope="${escapeHtml(chg.id)}">Accept as Paid Scope Add-on</button>`
                                : ""
                        }
                    </div>
                `;
            })
            .join("");
    }

    function renderAll() {
        if (state.project) {
            document.getElementById("input-title").value = state.project.title || "";
            document.getElementById("input-client").value = state.project.clientName || "";
            document.getElementById("input-request").value = state.project.rawRequest || "";
        }
        updateHeaderAndCounts();
        renderProofTranscript();
        renderRequirements();
        renderRipplesAndScenarios();
        renderQuestions();
        renderBrief();
        renderScopeMonitor();
    }

    function buildMarkdownBrief(p) {
        const lines = [
            `# ${p.title} — VOWTRAIL Project Brief`,
            `**Client:** ${p.clientName}`,
            `**Requirement Clarity:** ${p.clarityScore}%`,
            `**Baseline Status:** ${p.baselineLocked ? "Locked" : "Draft"}`,
            "",
            "## Executive Summary",
            p.brief.summary,
            "",
            `**Target Deadline:** ${p.brief.deadline}`,
            `**Definition of Done:** ${p.brief.definitionOfDone}`,
            "",
            "## Deliverables Checklist",
            ...(p.brief.checklist || []).map((c) => `- [${c.done ? "x" : " "}] ${c.text}`),
            "",
            "## Evidence-Backed Requirements",
            ...(p.requirements || []).map(
                (r) => `- **${r.title}** (${r.status.toUpperCase()}): ${r.proofQuote ? `"${r.proofQuote}"` : "No quote in request"}`
            )
        ];
        return lines.join("\n");
    }

    async function initWorkspace() {
        const params = new URLSearchParams(window.location.search);
        const projectId = params.get("id");
        const sampleKey = params.get("sample");

        if (projectId) {
            const loaded = await window.VowtrailAPI.projects.get(projectId);
            if (loaded) {
                state.project = loaded;
                renderAll();
                return;
            }
        }

        if (sampleKey && window.VowtrailAPI.SAMPLE_TEMPLATES[sampleKey]) {
            const tpl = window.VowtrailAPI.SAMPLE_TEMPLATES[sampleKey];
            state.project = await window.VowtrailAPI.projects.create(tpl);
            window.history.replaceState({}, "", `?id=${encodeURIComponent(state.project.id)}`);
            renderAll();
            return;
        }

        // Default: prefill the classic "Build a modern website quickly." sample in the form
        const tpl = window.VowtrailAPI.SAMPLE_TEMPLATES.website;
        document.getElementById("input-title").value = tpl.title;
        document.getElementById("input-client").value = tpl.clientName;
        document.getElementById("input-request").value = tpl.rawRequest;
    }

    document.addEventListener("DOMContentLoaded", () => {
        initWorkspace();

        // Pipeline tab switching
        document.querySelectorAll("[data-ws-tab]").forEach((tab) => {
            tab.addEventListener("click", () => switchTab(tab.dataset.wsTab));
        });

        document.getElementById("btn-goto-ripples").addEventListener("click", () => switchTab("ripples"));
        document.getElementById("btn-goto-questions").addEventListener("click", () => switchTab("questions"));
        document.getElementById("btn-goto-brief").addEventListener("click", () => switchTab("brief"));

        // Sample chips
        document.querySelectorAll("[data-sample]").forEach((chip) => {
            chip.addEventListener("click", () => {
                const tpl = window.VowtrailAPI.SAMPLE_TEMPLATES[chip.dataset.sample];
                if (!tpl) return;
                document.getElementById("input-title").value = tpl.title;
                document.getElementById("input-client").value = tpl.clientName;
                document.getElementById("input-request").value = tpl.rawRequest;
            });
        });

        // Run Phrase-to-Proof Analysis
        document.getElementById("analyze-form").addEventListener("submit", async (e) => {
            e.preventDefault();
            const title = document.getElementById("input-title").value.trim();
            const clientName = document.getElementById("input-client").value.trim();
            const rawRequest = document.getElementById("input-request").value.trim();
            if (!rawRequest) return;

            const currentId = state.project ? state.project.id : null;
            const btn = document.getElementById("btn-run-analysis");
            btn.disabled = true;
            btn.textContent = "Analyzing...";
            try {
                state.project = await window.VowtrailAPI.analysis.analyze(currentId, {
                    title,
                    clientName,
                    rawRequest
                });
                state.selectedReqId = state.project.requirements[0] ? state.project.requirements[0].id : null;
                window.history.replaceState({}, "", `?id=${encodeURIComponent(state.project.id)}`);
                renderAll();
                const engineMsg =
                    state.project.analysisEngine === "ai"
                        ? "Analyzed via Gemini AI!"
                        : state.project.analysisEngine === "rule"
                        ? "Analyzed via FastAPI Rule-Based engine!"
                        : "Analyzed in Offline Demo mode (backend unreachable)";
                window.VowtrailUI.showToast(engineMsg);
            } finally {
                btn.disabled = false;
                btn.textContent = "Analyze Request →";
            }
        });

        // 3-Way filter pills
        document.querySelectorAll("[data-req-filter]").forEach((btn) => {
            btn.addEventListener("click", () => {
                document.querySelectorAll("[data-req-filter]").forEach((b) => b.classList.remove("active"));
                btn.classList.add("active");
                state.reqFilter = btn.dataset.reqFilter;
                renderRequirements();
            });
        });

        // Requirement click -> highlight Phrase-to-Proof quote
        document.getElementById("requirements-list").addEventListener("click", (e) => {
            const card = e.target.closest("[data-req-id]");
            if (!card) return;
            state.selectedReqId = card.dataset.reqId;
            renderProofTranscript();
            renderRequirements();
        });

        document.getElementById("proof-transcript").addEventListener("click", (e) => {
            const span = e.target.closest("[data-quote-req]");
            if (!span) return;
            state.selectedReqId = span.dataset.quoteReq;
            renderProofTranscript();
            renderRequirements();
        });

        // Ripple node selection
        document.getElementById("ripple-canvas").addEventListener("click", (e) => {
            const node = e.target.closest("[data-ripple-id]");
            if (!node) return;
            state.selectedRippleId = node.dataset.rippleId;
            renderRipplesAndScenarios();
        });

        // Scenario option selection
        document.getElementById("scenarios-grid").addEventListener("click", async (e) => {
            const card = e.target.closest("[data-select-option]");
            if (!card || !state.project) return;
            const optionId = card.dataset.selectOption;
            state.project = await window.VowtrailAPI.analysis.selectScenario(
                state.project.id,
                state.selectedRippleId,
                optionId
            );
            renderAll();
            window.VowtrailUI.showToast("Scenario selected & clarity updated");
        });

        // Save question answer
        document.getElementById("questions-list").addEventListener("click", async (e) => {
            const btn = e.target.closest("[data-save-question]");
            if (!btn || !state.project) return;
            const qId = btn.dataset.saveQuestion;
            const input = document.querySelector(`[data-question-input="${qId}"]`);
            state.project = await window.VowtrailAPI.analysis.answerQuestion(
                state.project.id,
                qId,
                input ? input.value.trim() : ""
            );
            renderAll();
            window.VowtrailUI.showToast("Client answer saved");
        });

        document.getElementById("btn-copy-questions").addEventListener("click", async () => {
            if (!state.project || !(state.project.questions || []).length) return;
            const text = state.project.questions
                .map((q, i) => `${i + 1}. [${q.priority}] ${q.question} (${q.impactNote})`)
                .join("\n");
            await navigator.clipboard.writeText(text);
            window.VowtrailUI.showToast("Questions copied to clipboard");
        });

        // Brief save & checklist
        document.getElementById("btn-save-brief").addEventListener("click", async () => {
            if (!state.project) return;
            state.project = await window.VowtrailAPI.brief.save(state.project.id, {
                summary: document.getElementById("brief-summary").value.trim(),
                deadline: document.getElementById("brief-deadline").value.trim(),
                definitionOfDone: document.getElementById("brief-dod").value.trim()
            });
            renderAll();
            window.VowtrailUI.showToast("Brief saved");
        });

        document.getElementById("btn-add-deliverable").addEventListener("click", async () => {
            if (!state.project) return;
            const inp = document.getElementById("new-deliverable-input");
            const txt = inp.value.trim();
            if (!txt) return;
            const nextChecklist = [
                ...(state.project.brief.checklist || []),
                { id: `chk-${Date.now()}`, text: txt, done: false }
            ];
            inp.value = "";
            state.project = await window.VowtrailAPI.brief.save(state.project.id, {
                checklist: nextChecklist
            });
            renderAll();
        });

        document.getElementById("brief-checklist").addEventListener("change", async (e) => {
            const box = e.target.closest("[data-toggle-chk]");
            if (!box || !state.project) return;
            const id = box.dataset.toggleChk;
            const nextChecklist = state.project.brief.checklist.map((item) =>
                item.id === id ? { ...item, done: box.checked } : item
            );
            state.project = await window.VowtrailAPI.brief.save(state.project.id, {
                checklist: nextChecklist
            });
            renderBrief();
        });

        document.getElementById("brief-checklist").addEventListener("click", async (e) => {
            const rm = e.target.closest("[data-remove-chk]");
            if (!rm || !state.project) return;
            const id = rm.dataset.removeChk;
            const nextChecklist = state.project.brief.checklist.filter((item) => item.id !== id);
            state.project = await window.VowtrailAPI.brief.save(state.project.id, {
                checklist: nextChecklist
            });
            renderAll();
        });

        document.getElementById("btn-copy-brief").addEventListener("click", async () => {
            if (!state.project) return;
            await navigator.clipboard.writeText(buildMarkdownBrief(state.project));
            window.VowtrailUI.showToast("Markdown brief copied");
        });

        document.getElementById("btn-print-brief").addEventListener("click", () => {
            window.print();
        });

        document.getElementById("btn-approve-baseline").addEventListener("click", async () => {
            if (!state.project) return;
            state.project = await window.VowtrailAPI.brief.approveBaseline(state.project.id);
            renderAll();
            window.VowtrailUI.showToast("Scope baseline approved & locked!");
        });

        // Scope Change Monitor
        document.getElementById("btn-sample-scope").addEventListener("click", () => {
            document.getElementById("scope-change-input").value =
                "Hey team! Also, can we add a multi-vendor marketplace, Stripe subscriptions, and an Android/iOS mobile app before launch?";
        });

        document.getElementById("btn-check-scope").addEventListener("click", async () => {
            if (!state.project) {
                window.VowtrailUI.showToast("Analyze a base project request first");
                return;
            }
            const msg = document.getElementById("scope-change-input").value.trim();
            if (!msg) return;
            state.project = await window.VowtrailAPI.scope.checkChange(state.project.id, msg);
            document.getElementById("scope-change-input").value = "";
            renderAll();
            window.VowtrailUI.showToast("Scope change impact detected");
        });

        document.getElementById("scope-alerts-list").addEventListener("click", async (e) => {
            const btn = e.target.closest("[data-accept-scope]");
            if (!btn || !state.project) return;
            const chgId = btn.dataset.acceptScope;
            state.project = await window.VowtrailAPI.scope.updateChangeStatus(
                state.project.id,
                chgId,
                "Accepted into Scope"
            );
            renderAll();
            window.VowtrailUI.showToast("Added to deliverables checklist");
        });
    });
})();
