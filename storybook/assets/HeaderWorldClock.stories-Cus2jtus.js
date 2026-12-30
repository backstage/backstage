import{j as t}from"./iframe-C4wVI7WI.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-BRuTs3cA.js";import{w as l}from"./appWrappers-BIzs4qri.js";import{H as a}from"./Header-DGp_nM_N.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-2g6960SG.js";import"./Grid-B1iFVq5z.js";import"./Link-XnWH8fCc.js";import"./index-NkY_ynQ8.js";import"./lodash-CigJWeEn.js";import"./useApp-Cj29DGJo.js";import"./index-B1HG6wYE.js";import"./useAnalytics-B03YpC9o.js";import"./makeStyles-iMECJnm3.js";import"./WebStorage-kDOpgwYf.js";import"./useAsync-By6Dd0Eu.js";import"./useMountedState-BUMTQDvD.js";import"./componentData-CcMd-8t3.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-DtX0Hyh2.js";import"./useIsomorphicLayoutEffect-Dn8OMkAV.js";import"./openLink-DZkKvTMJ.js";import"./BUIProvider-DY-wFgik.js";import"./Helmet-D3hjGC-4.js";import"./Box-BPvSxl3Z.js";import"./styled-BBmScHmt.js";import"./Breadcrumbs-B9wAeXmX.js";import"./index-B9sM2jn7.js";import"./Popover-CXFYb-i2.js";import"./Modal-CBLD3AaM.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-DzM0m-sR.js";import"./List-Bz1vPQHx.js";import"./ListContext-tfaB7FmM.js";import"./ListItem-D9KNCdYQ.js";import"./Page-CKzr43CX.js";import"./useMediaQuery-CKLes-_t.js";import"./Tooltip-Bf20Oqhc.js";import"./Popper-D33uTCnX.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
