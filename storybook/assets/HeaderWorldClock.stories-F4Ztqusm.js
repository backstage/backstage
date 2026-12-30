import{j as t}from"./iframe-C9QcaO5d.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-Bw_zGdH-.js";import{w as l}from"./appWrappers-Dif-a_IV.js";import{H as a}from"./Header-DOzYuR5P.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-n-f4UYCS.js";import"./Grid-BVUOCUX5.js";import"./Link-Bbmf4pwa.js";import"./index-B4i52ooy.js";import"./lodash-BxTJAaMe.js";import"./useApp-B3wYpWKV.js";import"./index-D7fci6R7.js";import"./useAnalytics-D0fhlMSH.js";import"./makeStyles-B9LasxsH.js";import"./WebStorage-CTBGPkHA.js";import"./useAsync-CTRtyZNb.js";import"./useMountedState-G5fxhfgL.js";import"./componentData-R-gWqypV.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-BsrSsXz0.js";import"./useIsomorphicLayoutEffect-DjxZwWUW.js";import"./openLink-zq1wqsa6.js";import"./BUIProvider-BrQ_Ctk8.js";import"./Helmet-BlpnAHUL.js";import"./Box-CvMJCwNL.js";import"./styled-DivZehE1.js";import"./Breadcrumbs-BsSbpMPc.js";import"./index-B9sM2jn7.js";import"./Popover-DXy11qGI.js";import"./Modal-pypuKMHj.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-CeT0qXLU.js";import"./List-DjChAE2b.js";import"./ListContext-Cg0-GKDC.js";import"./ListItem-BXKGHotZ.js";import"./Page-BbWchKg7.js";import"./useMediaQuery-BNzwBood.js";import"./Tooltip-WGnXReYR.js";import"./Popper-CVtCHvwp.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
