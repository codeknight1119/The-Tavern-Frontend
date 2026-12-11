
import { FirebaseUtils } from "../firebaseUtils.js";


const bossBarHolder = document.querySelector(
    "#campaignAdminUI .bossBarHolder"
);

const newBossBarBtn = document.querySelector(
    "#campaignAdminUI .PSB_newBossbar"
);

const template = document.querySelector(".playerScreenTemplate");

let campaignId = null;
let unsubscribeBossBars = null;

// Set up event listeners
newBossBarBtn?.addEventListener("click", createBossBar);
bossBarHolder?.addEventListener("change", handleBossBarChange);
bossBarHolder?.addEventListener("click", handleBossBarClick);


// Called by campaign.js when a campaign is selected
export function setBossBarCampaign(id) {
    campaignId = id;
    document.querySelector(".PSB_link").setAttribute("href", `https://wchs-thetavern.web.app/public/DM/screen/?campaignId=${id}`);

    // Stop listening to the previous campaign
    if (unsubscribeBossBars) {
        unsubscribeBossBars();
        unsubscribeBossBars = null;
    }

    bossBarHolder.innerHTML = "";

    if (!campaignId) return;

    // Listen for additions, modifications, and removals
    unsubscribeBossBars = FirebaseUtils.listenForDocUpdatesInCollection(
        `campaigns/${campaignId}/DMBoard`,
        updateBossBars
    );
}


// Create a new bossbar
async function createBossBar() {
    if (!campaignId) return;

    const data = {
        title: "New Bossbar",
        shown: true,
        maxHealth: 100,
        progress: 100
    };

    await FirebaseUtils.addDocument(
        `campaigns/${campaignId}/DMBoard`,
        data
    );

    // The Firestore listener will add it to the UI.
}


// Handle Firestore changes
function updateBossBars(id, type, data) {
    if (type === "removed") {
        const row = bossBarHolder.querySelector(
            `[data-id="${id}"]`
        );

        row?.remove();
        return;
    }

    let row = bossBarHolder.querySelector(
        `[data-id="${id}"]`
    );

    // Create the element if it doesn't exist
    if (!row) {
        const fragment = template.content.cloneNode(true);
        row = fragment.querySelector(".bossBar");

        row.dataset.id = id;
        bossBarHolder.appendChild(fragment);
    }

    // Update the UI with the Firestore data
    row.querySelector(".PSB_title").value = data.title ?? "";
    row.querySelector(".PSB_shown").checked = data.shown ?? false;
    row.querySelector(".PSB_maxHP").value = data.maxHealth ?? 100;
    row.querySelector(".PSB_current").value = data.progress ?? 0;
}


// Update a bossbar document
function updateBossBar(id, data) {
    if (!campaignId || !id) return;

    return FirebaseUtils.updateDocument(
        `campaigns/${campaignId}/DMBoard/${id}`,
        data
    );
}


// Handle changes to the inputs
function handleBossBarChange(event) {
    const row = event.target.closest(".bossBar");
    if (!row) return;

    const id = row.dataset.id;

    if (event.target.matches(".PSB_title")) {
        updateBossBar(id, {
            title: event.target.value
        });
    }

    if (event.target.matches(".PSB_shown")) {
        updateBossBar(id, {
            shown: event.target.checked
        });
    }

    if (event.target.matches(".PSB_maxHP")) {
        updateBossBar(id, {
            maxHealth: Number(event.target.value)
        });
    }

    if (event.target.matches(".PSB_current")) {
        updateBossBar(id, {
            progress: Number(event.target.value)
        });
    }
}


// Handle buttons inside each bossbar
function handleBossBarClick(event) {
    const row = event.target.closest(".bossBar");
    if (!row) return;

    const id = row.dataset.id;

    // Add or subtract HP
    if (event.target.matches(".PSB_changeHP_btn")) {
        const amountInput = row.querySelector(".PSB_changeHP_amt");
        const currentInput = row.querySelector(".PSB_current");

        const amount = Number(amountInput.value);
        const current = Number(currentInput.value);

        if (!Number.isFinite(amount) || !Number.isFinite(current)) return;

        updateBossBar(id, {
            progress: Math.max(0, current + amount)
        });

        amountInput.value = "";
    }

    // Remove bossbar
    if (event.target.matches(".PSB_remove")) {
        FirebaseUtils.deleteDocument(
            `campaigns/${campaignId}/DMBoard/${id}`
        );
    }
}
