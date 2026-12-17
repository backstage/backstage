import{j as t}from"./iframe-BFv1KBRp.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-DRetBiIM.js";import{w as l}from"./appWrappers-DMC-Drm9.js";import{H as a}from"./Header-B-k6LwpE.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-Cbb-K5VK.js";import"./Grid-DEav0Irs.js";import"./Link-CGSmK-g1.js";import"./index-Di3VzuL0.js";import"./lodash-gKJT__ud.js";import"./useApp-CKuEl0YG.js";import"./index-DhlBhLYj.js";import"./useAnalytics-DrKQtBJH.js";import"./makeStyles-CPVujuya.js";import"./WebStorage-DmEv2PF-.js";import"./useAsync-DcHawKR-.js";import"./useMountedState-CqY_z4Ry.js";import"./componentData-D5QkR9WR.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-Cw2YgptO.js";import"./useIsomorphicLayoutEffect-DL4gOODw.js";import"./openLink-J4TW872W.js";import"./BUIProvider-JHfFPaLN.js";import"./Helmet-Bm6qX9_N.js";import"./Box-1F2-PrOu.js";import"./styled-B9BZWCfL.js";import"./Breadcrumbs-DWprf2h9.js";import"./index-B9sM2jn7.js";import"./Popover-BqT715DQ.js";import"./Modal-O7HR-lro.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-51fGi6gP.js";import"./List-BT6fCg45.js";import"./ListContext-gOWPC7xb.js";import"./ListItem-BAqsZ4EW.js";import"./Page-DF1uNxxY.js";import"./useMediaQuery-BqFXnR9w.js";import"./Tooltip-CADWQdf7.js";import"./Popper-CZsNkW3N.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
  const clockConfigs: ClockConfig[] = [{
    label: 'NYC',
    timeZone: 'America/New_York'
  }, {
    label: 'UTC',
    timeZone: 'UTC'
  }, {
    label: 'STO',
    timeZone: 'Europe/Stockholm'
  }, {
    label: 'TYO',
    timeZone: 'Asia/Tokyo'
  }];
  const timeFormat: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  };
  return <Header title="Header World Clock" pageTitleOverride="Home">
      <HeaderWorldClock clockConfigs={clockConfigs} customTimeFormat={timeFormat} />
    </Header>;
}`,...e.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`() => {
  const clockConfigs: ClockConfig[] = [{
    label: 'NYC',
    timeZone: 'America/New_York'
  }, {
    label: 'UTC',
    timeZone: 'UTC'
  }, {
    label: 'STO',
    timeZone: 'Europe/Stockholm'
  }, {
    label: 'TYO',
    timeZone: 'Asia/Tokyo'
  }];
  const timeFormat: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  };
  return <Header title="24hr Header World Clock" pageTitleOverride="Home">
      <HeaderWorldClock clockConfigs={clockConfigs} customTimeFormat={timeFormat} />
    </Header>;
}`,...r.parameters?.docs?.source}}};const Q=["Default","TwentyFourHourClocks"];export{e as Default,r as TwentyFourHourClocks,Q as __namedExportsOrder,M as default};
