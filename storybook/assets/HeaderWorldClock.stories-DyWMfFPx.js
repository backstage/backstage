import{j as t}from"./iframe-szdneZM6.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-A056PGEu.js";import{w as l}from"./appWrappers-5uVhn7dn.js";import{H as a}from"./Header-fTC7A3qe.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-CLbdoNxI.js";import"./Grid-SiCYL2Wo.js";import"./Link-B2M_yq-3.js";import"./index-IoNi5qzc.js";import"./lodash-DRPFCqf6.js";import"./useApp-QawD6r60.js";import"./index-2ao5BfCM.js";import"./useAnalytics-BqPgCJIU.js";import"./makeStyles-SgP2m-mJ.js";import"./WebStorage-Bm0NfoB-.js";import"./useAsync-vO6_O7KV.js";import"./useMountedState-D-MrosUB.js";import"./componentData-BEBoObwh.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-Cr9fb2pP.js";import"./useIsomorphicLayoutEffect-DxQJc6PJ.js";import"./openLink-B_YCBKfk.js";import"./BUIProvider-BAhmEzix.js";import"./Helmet-CykedKv9.js";import"./Box-D4YQiuBY.js";import"./styled-DJRbxj96.js";import"./Breadcrumbs-Cj0shOLU.js";import"./index-B9sM2jn7.js";import"./Popover-DU4ztPpu.js";import"./Modal-Cx2oDEd0.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-CKfBM1rp.js";import"./List-C3w9skM3.js";import"./ListContext-BDK0epAV.js";import"./ListItem-DPFos1Ld.js";import"./Page-BBNtyHSy.js";import"./useMediaQuery-Iswl7jT7.js";import"./Tooltip-bD-W_2KN.js";import"./Popper-DSOuP5pZ.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
