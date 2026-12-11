import {listenForDocUpdatesInCollection} from "public/firebaseUtilsClass.js"

const params = new URLSearchParams(window.location.search);
const campaignId = params.get("campaignId")
if(!campaignId){
    document.getElementById("error").hidden = false;
    throw new Error("Missing ID")
}

const template = document.getElementById("bossbarTemplate")
const bossBarHolder = document.getElementById("bossbars")

function updateBoard(docData){
    docData.id = title;
    docData.hidden = !Boolean(doc.shown);
    docData.querySelector("#BB_title").innerText = doc.title;
    docData.max = doc.maxHealth;
    docData.progress = doc.progress;
}

function updateBoards(id, doc, changeType){
    switch(changeType){
        case("added"):
            const newBar = template.content.cloneNode(true);
            updateBoard(newBar)
            bossBarHolder.addChild(newBar);
        break;
        case("modified"):
            updateBoards(document.getElementById(id);)
        break;
        case("removed"):
            document.getElementById(id).remove()
        break;
    }
}


listenForDocUpdatesInCollection(`/campaigns/${campaignId}/DMBoards`, updateBoards)