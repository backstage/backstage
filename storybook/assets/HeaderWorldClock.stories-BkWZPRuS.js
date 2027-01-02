import{j as t}from"./iframe-BNlXRYEK.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-BQORl_e8.js";import{w as l}from"./appWrappers-XQZ6DRTO.js";import{H as a}from"./Header-DYQm1gZL.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-DNDjHf0b.js";import"./Grid-Bmkg7QZS.js";import"./Link-uS5oDYLC.js";import"./index-BCOPZXyV.js";import"./lodash-D6VhpK7m.js";import"./useApp-CdUwYFA7.js";import"./index-BV-7PmTv.js";import"./useAnalytics-BPj4m5rb.js";import"./makeStyles-BQH-pR7l.js";import"./WebStorage-B-k2Wmzc.js";import"./useAsync-DA8HnUYN.js";import"./useMountedState-DLgLr_Gd.js";import"./componentData-Bru02pIs.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-DXZ3v7WO.js";import"./useIsomorphicLayoutEffect-BW0YUz3M.js";import"./openLink-AYZy-tfI.js";import"./BUIProvider-e9feyfW7.js";import"./Helmet-CdVmHSUF.js";import"./Box-CWU-eLVr.js";import"./styled-CEMagi2J.js";import"./Breadcrumbs-C92dEGcQ.js";import"./index-B9sM2jn7.js";import"./Popover-CXU-3FNT.js";import"./Modal-D_FWR5mw.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-D1SvuqEC.js";import"./List-Be_IZXOy.js";import"./ListContext-DJycb_06.js";import"./ListItem-hmlZRqw5.js";import"./Page-DRZcZmjP.js";import"./useMediaQuery-BLMFaO9_.js";import"./Tooltip-D2Pf4tD0.js";import"./Popper-BdDO4VQz.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
