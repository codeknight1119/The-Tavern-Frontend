import { FirebaseUtils } from "../../firebaseUtils.js";

const params = new URLSearchParams(window.location.search);
const campaignId = params.get("campaignId")
if(!campaignId){
    document.getElementById("error").hidden = false;
    throw new Error("Missing ID")
}

const template = document.getElementById("bossbarTemplate")
const bossBarHolder = document.getElementById("bossbars")


function updateBoard(element, id, doc) {
    element.id = id;
    element.hidden = !Boolean(doc.shown);

    element.querySelector(".BB_title").innerText = doc.title;

    const progress = element.querySelector(".BB_progress");
    progress.max = doc.maxHealth;
    progress.value = doc.progress;
}

function updateBoards(id, changeType, doc) {
    switch (changeType) {
        case "added": {
            const newBar = template.content.firstElementChild.cloneNode(true);
            updateBoard(newBar, id, doc);
            bossBarHolder.appendChild(newBar);
            break;
        }

        case "modified": {
            const existingBar = document.getElementById(id);
            if (existingBar) {
                updateBoard(existingBar, id, doc);
            }
            break;
        }

        case "removed": {
            document.getElementById(id)?.remove();
            break;
        }
    }
}

FirebaseUtils.listenForDocUpdatesInCollection(`/campaigns/${campaignId}/DMBoard`, updateBoards)
