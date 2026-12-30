const icons={
 chat:'M21 11.5a9 9 0 0 1-9 9H4l1.7-4A9 9 0 1 1 21 11.5Z M8 10h8M8 14h5',computer:'M3 4h18v13H3zM12 17v3M7 21h10',swarm:'M12 2a3 3 0 1 0 .01 0M5 15a3 3 0 1 0 .01 0M19 15a3 3 0 1 0 .01 0M10.5 8 6 15m7.5-7 4.5 7M8 18h8',
 layout:'M3 4h18v16H3zM3 10h18M9 10v10',
 branch:'M6 3v12m0 0a3 3 0 1 0 .1 0M18 3a3 3 0 1 0 .1 0M6 15c0-6 12 0 12-6',
 cube:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10',
 stack:'m12 3-10 5 10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
 help:'M12 2a10 10 0 1 0 .1 0M9 9a3 3 0 1 1 4 3q-1 0-1 2m0 3h.1',
 plus:'M12 5v14M5 12h14',x:'m6 6 12 12M6 18 18 6',search:'M10 3a7 7 0 1 0 .1 0m5 12 6 6',
 cpu:'M5 5h14v14H5zm4 4h6v6H9zM9 2v3m6-3v3m7 4h-3m3 6h-3M9 22v-3m6 3v-3M2 9h3m-3 6h3',
 menu:'M3 6h18M3 12h18M3 18h18',sliders:'M3 7h5m4 0h9M3 17h10m4 0h4M10 5a2 2 0 1 0 .1 0M15 15a2 2 0 1 0 .1 0',
 send:'M4 19 19 4M5 4h14v14',code:'M7 7 2 12l5 5m10-10 5 5-5 5M14 4l-4 16',
 list:'m3 6 2 2 4-4m3 2h9m-18 7 2 2 4-4m3 2h9M3 20h18',
 shield:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8 12l3 3 5-6',
 back:'m11 5-7 7 7 7M4 12h16',star:'m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
 edit:'M3 21l5-1L21 7l-4-4L4 16zm11-15 4 4',copy:'M9 9h12v12H9zM5 15H3V3h12v2',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5'
}
for(const el of document.querySelectorAll('[data-icon]')){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path')
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
 path.setAttribute('d',icons[el.dataset.icon]);svg.append(path);el.prepend(svg)
}
