import{j as t}from"./iframe-CwWUWm1g.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-DfuA4_U4.js";import{w as l}from"./appWrappers-DBy2U5xV.js";import{H as a}from"./Header-FmnuIjNz.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-CCoHzrzB.js";import"./Grid-i-4XhruL.js";import"./Link-DnzZ0Y3K.js";import"./index-BDdHohtE.js";import"./lodash-BdiBT-R6.js";import"./useApp-3SkXNntr.js";import"./index-C2_WtRPq.js";import"./useAnalytics-BGX4IF7B.js";import"./makeStyles-KYUPvA0v.js";import"./WebStorage-B4NWj_eQ.js";import"./useAsync-CoGcGSvT.js";import"./useMountedState-C7FyJObX.js";import"./componentData-B3TGh8wl.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-D0fTfl0N.js";import"./useIsomorphicLayoutEffect-JOSHUPHX.js";import"./openLink-Cbxvl05r.js";import"./BUIProvider-BNSYUh1v.js";import"./Helmet-N9DSWyzH.js";import"./Box-BT7us7bQ.js";import"./styled-Ci2gZWav.js";import"./Breadcrumbs-DKHY-rnm.js";import"./index-B9sM2jn7.js";import"./Popover-D5NF4pcd.js";import"./Modal-BGkboyPr.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-CkgFLjCm.js";import"./List-WELcCygH.js";import"./ListContext-E7U20hRO.js";import"./ListItem-DUNqA_LU.js";import"./Page-DHvNKoU6.js";import"./useMediaQuery-BxZ9Y0As.js";import"./Tooltip-BA6SWGbU.js";import"./Popper-CUQADxlk.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
