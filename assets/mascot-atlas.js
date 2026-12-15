/* Four high-detail sheets, sixteen complete frames each, matching the emotion art. */
window.MASCOT_HD_ATLASES=Object.fromEntries(Object.entries({idleWave:'idle-wave',walkHappy:'walk-happy',peekSleep:'peek-sleep',dragLand:'drag-land'}).map(([key,name])=>[key,new URL('assets/mascot-hd-'+name+'.webp',document.baseURI).href]));
