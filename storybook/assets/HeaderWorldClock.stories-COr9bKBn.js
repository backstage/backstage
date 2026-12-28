import{j as t}from"./iframe-Cwfxd84X.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-DeuLpD_5.js";import{w as l}from"./appWrappers-BS0pCXJY.js";import{H as a}from"./Header-yK7d4imv.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-CGOAaa-9.js";import"./Grid-Tal3aHRY.js";import"./Link-BCak0Yc7.js";import"./index-6cxpfgv_.js";import"./lodash-Bi5wsHix.js";import"./useApp-BsOQS6si.js";import"./index-BCaTiDMj.js";import"./useAnalytics-CD6d48-M.js";import"./makeStyles-heFLZb9Z.js";import"./WebStorage-J9JdJLcC.js";import"./useAsync-CisKE66v.js";import"./useMountedState-f56gc2L3.js";import"./componentData--sKnNj1l.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-9SzZduIV.js";import"./useIsomorphicLayoutEffect-CxDTdVVu.js";import"./openLink-obHgafK9.js";import"./BUIProvider-B-LVQRdr.js";import"./Helmet-D0F3uvRn.js";import"./Box-B4DgKTqG.js";import"./styled-Ddr5tRTd.js";import"./Breadcrumbs-B0bibhSu.js";import"./index-B9sM2jn7.js";import"./Popover-D8DDhNn4.js";import"./Modal-DFze_-5M.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-Ds_MySAQ.js";import"./List-BN9zBdpb.js";import"./ListContext-CrAEKFTD.js";import"./ListItem-B6mz3t8F.js";import"./Page-mi68b1Hz.js";import"./useMediaQuery-CV34Gd1Y.js";import"./Tooltip-I7LPCsdz.js";import"./Popper-CknA5t-O.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
