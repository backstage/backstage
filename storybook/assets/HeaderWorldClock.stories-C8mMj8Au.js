import{j as t}from"./iframe-D_DdQ-Pr.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-CGvB0whA.js";import{w as l}from"./appWrappers-CGtI1UCB.js";import{H as a}from"./Header-BhqFPCDy.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-Tv_izZKr.js";import"./Grid-BMG7krsW.js";import"./Link-DL80Vzkj.js";import"./index-uWLZnRJJ.js";import"./lodash-BeFoz0Oe.js";import"./useApp-eQom_P2I.js";import"./index-DSy8NTW0.js";import"./useAnalytics-CSUpMkEK.js";import"./makeStyles-B6ick5vl.js";import"./WebStorage-5rXcwBRf.js";import"./useAsync-rSzCkO_W.js";import"./useMountedState-DvmiVw_i.js";import"./componentData-CljpvzmT.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-MnFweK4h.js";import"./useIsomorphicLayoutEffect-CXG2X2-6.js";import"./BUIProvider-lwDKrzWS.js";import"./Helmet-bGxah2gx.js";import"./Box-BSUpF-_n.js";import"./styled-CpthwMAl.js";import"./Breadcrumbs-yPejwJfn.js";import"./index-B9sM2jn7.js";import"./Popover-CDuekdaA.js";import"./Modal-D0BYmxUx.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-Cy4Zq97H.js";import"./List-BBuQ1tbI.js";import"./ListContext-FB2xCtc1.js";import"./ListItem-h9EiUaQb.js";import"./Page-BuGMKrOW.js";import"./useMediaQuery-B-U8jdgC.js";import"./Tooltip-SdDIaQDq.js";import"./Popper-KVk-B5NP.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
