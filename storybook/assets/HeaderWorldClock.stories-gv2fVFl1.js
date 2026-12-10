import{j as t}from"./iframe-Xqj5exDl.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-BZJu_RGl.js";import{w as l}from"./appWrappers-C-LlfdbO.js";import{H as a}from"./Header-BXTnGrBh.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-D3XRjSW4.js";import"./Grid-Hy0dlM_k.js";import"./Link-PMSAwojS.js";import"./index-CNiz3oPz.js";import"./lodash-aPqeqUtF.js";import"./useApp-DWMOCidb.js";import"./index-DVwbtEVk.js";import"./useAnalytics-C9KFNZue.js";import"./makeStyles-CtoWRnlV.js";import"./WebStorage-Bzway4w6.js";import"./useAsync-Br5zWbw_.js";import"./useMountedState-BqZrT9v7.js";import"./componentData-BOfxTiWs.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-DXo_G57A.js";import"./useIsomorphicLayoutEffect-BJ0CyJDy.js";import"./BUIProvider-DKvu_SuR.js";import"./Helmet-BrV5D6L8.js";import"./Box-DuWJwARr.js";import"./styled-CiAGlbhE.js";import"./Breadcrumbs-BUKBe1aZ.js";import"./index-B9sM2jn7.js";import"./Popover-B914t3cj.js";import"./Modal-C_8_B0i1.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-5vMD--hr.js";import"./List-AeFJC1k5.js";import"./ListContext-No5w5Upa.js";import"./ListItem-D-cz_zQ3.js";import"./Page-1lDSSMod.js";import"./useMediaQuery-BM0xLe7X.js";import"./Tooltip-_zGeWD3r.js";import"./Popper-DO79bzQ4.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
