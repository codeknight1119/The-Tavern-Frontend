import { FirebaseUtils } from "../firebaseUtils.js";

const bossBarHolder = document.querySelector("#campaignAdminUI .bossBarHolder");
const initiativeList = document.querySelector("#campaignAdminUI .initiative-list");
const newBossBarBtn = document.querySelector("#campaignAdminUI .PSB_newBossbar");
const newCreatureForm = document.querySelector("#campaignAdminUI .initiative-add-form");
const bossbarTemplate = document.querySelector(".playerScreenTemplate");
const creatureTemplate = document.querySelector(".initiativeCreatureTemplate");
const initiativeStatus = document.querySelector("#campaignAdminUI .initiative-status");
const nextTurnBtn = document.querySelector("#campaignAdminUI .initiative-next");
const previousTurnBtn = document.querySelector("#campaignAdminUI .initiative-previous");

let campaignId = null;
let unsubscribeBossBars = null;
let boardItems = new Map();
let currentTurnId = null;

newBossBarBtn?.addEventListener("click", createBossBar);
bossBarHolder?.addEventListener("change", handleBossBarChange);
bossBarHolder?.addEventListener("click", handleBossBarClick);
newCreatureForm?.addEventListener("submit", createCreature);
initiativeList?.addEventListener("change", handleInitiativeChange);
initiativeList?.addEventListener("click", handleInitiativeClick);
nextTurnBtn?.addEventListener("click", () => moveTurn(1));
previousTurnBtn?.addEventListener("click", () => moveTurn(-1));

export function setBossBarCampaign(id) {
    campaignId = id;
    const link = document.querySelector("#campaignAdminUI .PSB_link");
    if (link && id) {
        link.href = `https://wchs-thetavern.web.app/public/DM/screen/?campaignId=${encodeURIComponent(id)}`;
    }

    unsubscribeBossBars?.();
    unsubscribeBossBars = null;
    boardItems.clear();
    currentTurnId = null;
    bossBarHolder?.replaceChildren();
    initiativeList?.replaceChildren();

    if (!campaignId) return;

    unsubscribeBossBars = FirebaseUtils.listenForDocUpdatesInCollection(
        `campaigns/${campaignId}/DMBoard`,
        updateBoardItems
    );
}

async function createBossBar() {
    if (!campaignId) return;
    await FirebaseUtils.addDocument(`campaigns/${campaignId}/DMBoard`, {
        type: "bossbar",
        title: "New Bossbar",
        shown: true,
        maxHealth: 100,
        progress: 100,
        initiative: null,
        trackerShown: true
    });
}

async function createCreature(event) {
    event.preventDefault();
    if (!campaignId) return;

    const nameInput = newCreatureForm.querySelector(".initiative-new-name");
    const initiativeInput = newCreatureForm.querySelector(".initiative-new-score");
    const hpInput = newCreatureForm.querySelector(".initiative-new-hp");
    const maxHpInput = newCreatureForm.querySelector(".initiative-new-max-hp");
    const name = nameInput.value.trim();
    const initiative = Number(initiativeInput.value);
    const currentHP = Number(hpInput.value);
    const maxHP = Number(maxHpInput.value);

    if (!name || !Number.isFinite(initiative) || !Number.isFinite(currentHP) ||
        !Number.isFinite(maxHP) || maxHP < 0 || currentHP < 0) {
        initiativeStatus.textContent = "Enter a name and valid initiative and HP values.";
        return;
    }

    try {
        await FirebaseUtils.addDocument(`campaigns/${campaignId}/DMBoard`, {
            type: "creature",
            title: name,
            initiative,
            currentHP,
            maxHP,
            trackerShown: true
        });
        newCreatureForm.reset();
        initiativeStatus.textContent = "";
    } catch (error) {
        console.error("Could not add initiative creature:", error);
        initiativeStatus.textContent = "Could not add that creature. Check campaign permissions.";
    }
}

function updateBoardItems(id, type, data) {
    if (type === "removed") {
        boardItems.delete(id);
        bossBarHolder?.querySelector(`[data-id="${CSS.escape(id)}"]`)?.remove();
        if (currentTurnId === id) currentTurnId = null;
        renderInitiative();
        return;
    }

    boardItems.set(id, { id, ...data });
    if (data.type !== "creature") {
        let row = bossBarHolder?.querySelector(`[data-id="${CSS.escape(id)}"]`);
        if (!row && bossbarTemplate) {
            const fragment = bossbarTemplate.content.cloneNode(true);
            row = fragment.querySelector(".bossBar");
            row.dataset.id = id;
            bossBarHolder.appendChild(fragment);
        }
        if (row) {
            row.querySelector(".PSB_title").value = data.title ?? "";
            row.querySelector(".PSB_shown").checked = data.shown ?? false;
            row.querySelector(".PSB_maxHP").value = data.maxHealth ?? 100;
            row.querySelector(".PSB_current").value = data.progress ?? 0;
            row.querySelector(".PSB_initiative").value = data.initiative ?? "";
        }
    } else {
        bossBarHolder?.querySelector(`[data-id="${CSS.escape(id)}"]`)?.remove();
    }

    renderInitiative();
}

function updateBoardItem(id, data) {
    if (!campaignId || !id) return Promise.resolve();
    return FirebaseUtils.updateDocument(`campaigns/${campaignId}/DMBoard/${id}`, data);
}

function handleBossBarChange(event) {
    const row = event.target.closest(".bossBar");
    if (!row) return;
    const id = row.dataset.id;

    if (event.target.matches(".PSB_title")) updateBoardItem(id, { title: event.target.value });
    if (event.target.matches(".PSB_shown")) updateBoardItem(id, { shown: event.target.checked });
    if (event.target.matches(".PSB_maxHP")) updateBoardItem(id, { maxHealth: Number(event.target.value) });
    if (event.target.matches(".PSB_current")) updateBoardItem(id, { progress: Number(event.target.value) });
    if (event.target.matches(".PSB_initiative")) {
        const value = event.target.value.trim();
        updateBoardItem(id, { initiative: value === "" ? null : Number(value) });
    }
}

function handleBossBarClick(event) {
    const row = event.target.closest(".bossBar");
    if (!row) return;
    const id = row.dataset.id;

    if (event.target.matches(".PSB_changeHP_btn")) {
        const amount = Number(row.querySelector(".PSB_changeHP_amt").value);
        const current = Number(row.querySelector(".PSB_current").value);
        if (!Number.isFinite(amount) || !Number.isFinite(current)) return;
        updateBoardItem(id, { progress: Math.max(0, current + amount) });
        row.querySelector(".PSB_changeHP_amt").value = "";
    }

    if (event.target.matches(".PSB_remove")) {
        FirebaseUtils.deleteDocument(`campaigns/${campaignId}/DMBoard/${id}`);
    }
}

function getTurnOrder() {
    return [...boardItems.values()]
        .filter(item => Number.isFinite(Number(item.initiative)) &&
            item.initiative !== null && item.initiative !== "" &&
            item.trackerShown !== false)
        .sort((a, b) => Number(b.initiative) - Number(a.initiative) ||
            String(a.title || "").localeCompare(String(b.title || "")));
}

function renderInitiative() {
    if (!initiativeList) return;
    const order = [...boardItems.values()]
        .filter(item => Number.isFinite(Number(item.initiative)) &&
            item.initiative !== null && item.initiative !== "")
        .sort((a, b) => Number(b.initiative) - Number(a.initiative) ||
            String(a.title || "").localeCompare(String(b.title || "")));

    if (!order.some(item => item.id === currentTurnId && item.trackerShown !== false)) {
        currentTurnId = getTurnOrder()[0]?.id ?? null;
    }

    initiativeList.replaceChildren();
    if (order.length === 0) {
        const empty = document.createElement("p");
        empty.className = "initiative-empty";
        empty.textContent = "Add creatures above, or set initiative on a bossbar to include it here.";
        initiativeList.appendChild(empty);
    }

    order.forEach(item => {
        const fragment = creatureTemplate.content.cloneNode(true);
        const row = fragment.querySelector(".initiative-row");
        row.dataset.id = item.id;
        row.classList.toggle("is-current-turn", item.id === currentTurnId && item.trackerShown !== false);
        row.classList.toggle("is-hidden-creature", item.trackerShown === false);
        row.querySelector(".initiative-name").textContent = item.title || "Unnamed creature";
        row.querySelector(".initiative-score").value = item.initiative;
        row.querySelector(".initiative-hp").value =
            item.type === "creature" ? (item.currentHP ?? 0) : (item.progress ?? 0);
        row.querySelector(".initiative-max-hp").value =
            item.type === "creature" ? (item.maxHP ?? 0) : (item.maxHealth ?? 0);
        row.querySelector(".initiative-visible").checked = item.trackerShown !== false;
        row.querySelector(".initiative-visible-label").textContent =
            item.trackerShown === false ? "Hidden" : "In turn order";
        initiativeList.appendChild(fragment);
    });

    if (initiativeStatus && order.length > 0) {
        initiativeStatus.textContent = currentTurnId
            ? `Current turn: ${boardItems.get(currentTurnId)?.title || "Unknown"}`
            : "No visible creatures in the turn order.";
    }
}

function handleInitiativeChange(event) {
    const row = event.target.closest(".initiative-row");
    if (!row) return;
    const item = boardItems.get(row.dataset.id);
    if (!item) return;
    const id = item.id;

    if (event.target.matches(".initiative-score")) {
        const value = event.target.value.trim();
        updateBoardItem(id, { initiative: value === "" ? null : Number(value) });
    }
    if (event.target.matches(".initiative-hp")) {
        updateBoardItem(id, item.type === "creature"
            ? { currentHP: Number(event.target.value) }
            : { progress: Number(event.target.value) });
    }
    if (event.target.matches(".initiative-max-hp")) {
        updateBoardItem(id, item.type === "creature"
            ? { maxHP: Number(event.target.value) }
            : { maxHealth: Number(event.target.value) });
    }
    if (event.target.matches(".initiative-visible")) {
        updateBoardItem(id, { trackerShown: event.target.checked });
    }
}

function handleInitiativeClick(event) {
    const row = event.target.closest(".initiative-row");
    if (!row || !event.target.matches(".initiative-remove")) return;
    FirebaseUtils.deleteDocument(`campaigns/${campaignId}/DMBoard/${row.dataset.id}`);
}

function moveTurn(direction) {
    const order = getTurnOrder();
    if (order.length === 0) {
        currentTurnId = null;
        renderInitiative();
        return;
    }
    const index = order.findIndex(item => item.id === currentTurnId);
    const nextIndex = index < 0
        ? (direction > 0 ? 0 : order.length - 1)
        : (index + direction + order.length) % order.length;
    currentTurnId = order[nextIndex].id;
    renderInitiative();
}
