import{j as t}from"./iframe-BlM7CLkO.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-C80rT1Po.js";import{w as l}from"./appWrappers-BzCL2-EI.js";import{H as a}from"./Header-DqebsInz.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-Co4LFcbN.js";import"./Grid-gxShcyVu.js";import"./Link-b_qdczur.js";import"./index-BY5YzNxM.js";import"./lodash-CsEjIxXX.js";import"./useApp-DHRBq41d.js";import"./index-CAGuPtvf.js";import"./useAnalytics-Co7qd1Jt.js";import"./makeStyles-aNteA64Z.js";import"./WebStorage-CFJVAILO.js";import"./useAsync-CbSjxYTh.js";import"./useMountedState-KJlKOzhO.js";import"./componentData-wkVXsVYz.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-DqSM9E2x.js";import"./useIsomorphicLayoutEffect-CYgLstfb.js";import"./openLink-Dq5Cq5iB.js";import"./BUIProvider-Cytnwey5.js";import"./Helmet-CnfLREYw.js";import"./Box-BcDK0AQc.js";import"./styled-fNdlg4Pr.js";import"./Breadcrumbs-BM9-dC9W.js";import"./index-B9sM2jn7.js";import"./Popover-B--d_dOG.js";import"./Modal-C6IyvRUW.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-5n-VrwL1.js";import"./List-Cv9b5IFz.js";import"./ListContext-3xG2E3mn.js";import"./ListItem-BIFvhVCV.js";import"./Page-Dr9BGPLN.js";import"./useMediaQuery-Sy9h_6QD.js";import"./Tooltip-3BzTA02U.js";import"./Popper-DvEk04ba.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
