import{j as t}from"./iframe-XwtndbO8.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-BJqEIRUd.js";import{w as l}from"./appWrappers-dJQoAUi8.js";import{H as a}from"./Header-ChbxJm_G.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-CFIx5Pmd.js";import"./Grid-D513z6rC.js";import"./Link-CEuQ2dCm.js";import"./index-cX39nONS.js";import"./lodash-DuAVa9O4.js";import"./useApp-DkVrTKBL.js";import"./index-CVZ5iPEd.js";import"./useAnalytics-erY998KG.js";import"./makeStyles-DqfOfnte.js";import"./WebStorage-CLqely7b.js";import"./useAsync-Gs0ZMIXc.js";import"./useMountedState-DHQuN0u5.js";import"./componentData-D8evI0gm.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-Bff68fIG.js";import"./useIsomorphicLayoutEffect-Eb2WywiM.js";import"./openLink-BRPB1VdZ.js";import"./BUIProvider-Dw3nvmIw.js";import"./Helmet-CLhk4-P1.js";import"./Box-CDAQb1Ir.js";import"./styled-Dv3qYaTm.js";import"./Breadcrumbs-CwP9jaUJ.js";import"./index-B9sM2jn7.js";import"./Popover-DTz8Uk3q.js";import"./Modal-CGK07hQr.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-D8qO7oJs.js";import"./List-DAY2n_AX.js";import"./ListContext-BWQv0Cvv.js";import"./ListItem-j4hLsm1-.js";import"./Page-DZvnNKSH.js";import"./useMediaQuery-CYWRQLcs.js";import"./Tooltip-71Dds7HD.js";import"./Popper-Dv7QfgUD.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
