import{j as t}from"./iframe-DFggDLQ0.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-BcTgZ_PP.js";import{w as l}from"./appWrappers-BAK8U0RM.js";import{H as a}from"./Header-a6ZrriCN.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-Dvs_dUcu.js";import"./Grid-D6g8TUk8.js";import"./Link-DIMVRPlg.js";import"./index-6b55QQco.js";import"./lodash-CFW3AhC0.js";import"./useApp-CEsrOti5.js";import"./index-CXPztUnl.js";import"./useAnalytics-M_plqdMz.js";import"./makeStyles-B3B_UzSr.js";import"./WebStorage-BZIPAeux.js";import"./useAsync-eM2B-r_8.js";import"./useMountedState-CsoZlXxs.js";import"./componentData-Cg9jgGFi.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-WxtmS4RY.js";import"./useIsomorphicLayoutEffect-C9weZTKW.js";import"./openLink-Du8f0m7Z.js";import"./BUIProvider-ECuJ9-5B.js";import"./Helmet-CwAP0F3o.js";import"./Box-Dy7bpnW8.js";import"./styled-DnyVBEdI.js";import"./Breadcrumbs-CBVnZ8Cz.js";import"./index-B9sM2jn7.js";import"./Popover-5uYKgDaZ.js";import"./Modal-DLyuZpiE.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-SGWW_N7q.js";import"./List-CvgGnR9H.js";import"./ListContext-DNiX80zx.js";import"./ListItem-CelnymNa.js";import"./Page-frJBNkLT.js";import"./useMediaQuery-DvckwSXm.js";import"./Tooltip-f8BydLr7.js";import"./Popper-br-f3FeM.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
