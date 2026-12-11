import { FirebaseUtils } from "../firebaseUtils.js";

const bossBarHolder = document.querySelector(
    "#campaignAdminUI .bossBarHolder"
);

const newBossBarBtn = document.querySelector(".PSB_newBossbar");

newBossBarBtn.addEventListener("click", createBossBar);

//bossBarHolder.addEventListener("click", handleBossBarClick);
bossBarHolder.addEventListener("change", handleBossBarChange);

let campaignId = null;

function setBossBarCampaign(id){ campaignId = id; }

function createBossBar(documentId = null){
    const fragment = template.content.cloneNode(true);
    const row = fragment.querySelector(".bossBar");

    if(id !== null){
        row.dataset.id = documentId;
    }else{
        const id = Firebase.addDocument(`campaigns/${campaignId}/DMBoard`, {})
        row.dataset.id = id;
    }

    bossBarHolder.appendChild(fragment);
}

function updateBossBar(id, data){
    Firebase.updateDocument(`campaigns/${campaignId}/DMBoard/${id}`, data)
}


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