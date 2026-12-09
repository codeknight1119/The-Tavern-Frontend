export function renderCalendar () {
    const calendarEl = document.getElementById("calendar");
    const calendar = new FullCalendar.Calendar(calendarEl, {
        initialView: "dayGridMonth",
        height: "100%",
        expandRows: true,
        fixedWeekCount: true,
        handleWindowResize: true,
        headerToolbar: false,
        datesSet: function(info){
            const date = calendar.getDate()
            const month = date.toLocaleString('en-US', {month: 'long'});
            const year = date.getFullYear();
            document.getElementById("CalTitle").innerText = `${month} ${year}`
        },
        events: [
            {title:"test", date: "2026-12-10"}
        ]
    });

    document.querySelector("#cal_next").addEventListener("click",()=>{
        calendar.next()
    })
    document.querySelector("#cal_back").addEventListener("click",()=>{
        calendar.prev()
    })

    calendar.render();
    requestAnimationFrame(() => calendar.updateSize());
}