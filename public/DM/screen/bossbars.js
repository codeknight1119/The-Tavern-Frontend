import { FirebaseUtils } from "../../firebaseUtils.js";

const params = new URLSearchParams(window.location.search);
const campaignId = params.get("campaignId");
if (!campaignId) {
    document.getElementById("error").hidden = false;
    throw new Error("Missing campaign ID");
}

const template = document.getElementById("bossbarTemplate");
const bossBarHolder = document.getElementById("bossbars");

function updateBoard(element, id, doc) {
    element.id = id;
    element.hidden = !Boolean(doc.shown);
    element.querySelector(".BB_title").innerText = doc.title || "Boss";

    const progress = element.querySelector(".BB_progress");
    progress.max = Number(doc.maxHealth) || 1;
    progress.value = Math.max(0, Math.min(Number(doc.progress) || 0, progress.max));
}

function updateBoards(id, changeType, doc) {
    if (changeType === "removed" || doc?.type === "creature") {
        document.getElementById(id)?.remove();
        return;
    }

    let element = document.getElementById(id);
    if (changeType === "added" && !element) {
        element = template.content.firstElementChild.cloneNode(true);
        bossBarHolder.appendChild(element);
    }

    if (element) updateBoard(element, id, doc);
}

FirebaseUtils.listenForDocUpdatesInCollection(
    `/campaigns/${campaignId}/DMBoard`,
    updateBoards
);
