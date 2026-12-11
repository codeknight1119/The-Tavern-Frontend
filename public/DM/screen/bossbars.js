import {Firebase} from "public/firebaseUtilsClass.js"

const params = new URLSearchParams(window.location.search);
const campaignId = params.get("campaignId")
if(!campaignId){
    document.getElementById("error").hidden = false;
    throw new Error("Missing ID")
}

const template = document.getElementById("bossbarTemplate")
const bossBarHolder = document.getElementById("bossbars")

function updateBoard(element, doc){
    element.id = doc.title;
    element.hidden = !Boolean(doc.shown);
    element.querySelector("#BB_title").innerText = doc.title;
    element.max = doc.maxHealth;
    element.progress = doc.progress;
}

function updateBoards(id, doc, changeType){
    switch(changeType){
        case("added"):
            const newBar = template.content.cloneNode(true);
            updateBoard(newBar)
            bossBarHolder.appendChild(newBar);
        break;
        case("modified"):
            updateBoards(document.getElementById(id));
        break;
        case("removed"):
            document.getElementById(id).remove();
        break;
    }
}


Firebase.listenForDocUpdatesInCollection(`/campaigns/${campaignId}/DMBoards`, updateBoards)