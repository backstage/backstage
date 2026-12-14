import{j as t}from"./iframe-DrKxG0dR.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-Rxi2vfMJ.js";import{w as l}from"./appWrappers-CCp8pJqS.js";import{H as a}from"./Header-UejOznsR.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-DqijQ3b1.js";import"./Grid-DsVkw9lL.js";import"./Link-BzCmGl14.js";import"./index-0hbZtHfD.js";import"./lodash-B1Cz28a2.js";import"./useApp-feNaD8Rw.js";import"./index-DDI0tmA0.js";import"./useAnalytics-5HekYuAO.js";import"./makeStyles-DhuPBfE9.js";import"./WebStorage-DPcS49UR.js";import"./useAsync-BzAGKAAU.js";import"./useMountedState-CaWlJeoE.js";import"./componentData-DkV5tUSV.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-BjCnwu4F.js";import"./useIsomorphicLayoutEffect-j26NfYjz.js";import"./BUIProvider-DO3kE9CM.js";import"./Helmet-D5qy1jIA.js";import"./Box-CnkKIuW9.js";import"./styled-Cf-KLB6_.js";import"./Breadcrumbs-COn-V5sP.js";import"./index-B9sM2jn7.js";import"./Popover-DSEhMEev.js";import"./Modal-DupjsqVQ.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-wPwRZVzd.js";import"./List-DZfd2Fqr.js";import"./ListContext-FBiAvLq8.js";import"./ListItem-CRUpv0TW.js";import"./Page-CdZAn40T.js";import"./useMediaQuery-SJ4fYHlK.js";import"./Tooltip-Co_GCMZI.js";import"./Popper-CC69NjQi.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
}`,...r.parameters?.docs?.source}}};const M=["Default","TwentyFourHourClocks"];export{e as Default,r as TwentyFourHourClocks,M as __namedExportsOrder,L as default};
