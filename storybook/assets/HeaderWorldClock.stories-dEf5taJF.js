import{j as t}from"./iframe-b-099oUY.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-D65YbWxD.js";import{w as l}from"./appWrappers-DmT_EeBt.js";import{H as a}from"./Header-CaEsEDCr.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-DdHajPR7.js";import"./Grid-OGU4AuxV.js";import"./Link-M6rUis4h.js";import"./index-C3PzfHZq.js";import"./lodash-BeFDzT7c.js";import"./useApp-CTv_aIDl.js";import"./index-BXF8Aip-.js";import"./useAnalytics-BGNytMQe.js";import"./makeStyles-nA4O9eDo.js";import"./WebStorage-DVUelP9W.js";import"./useAsync-Bnw54Jji.js";import"./useMountedState-D5odrCO1.js";import"./componentData-Dncru8FE.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-OQdFa9c0.js";import"./useIsomorphicLayoutEffect-F3m3ncHL.js";import"./openLink-CkS9OkJI.js";import"./BUIProvider-Z9tRFW02.js";import"./Helmet-OAbfSc4-.js";import"./Box-D9XveD31.js";import"./styled-DFOIeRYe.js";import"./Breadcrumbs-D_l4VI4Z.js";import"./index-B9sM2jn7.js";import"./Popover-CQq0BwMj.js";import"./Modal-DFDAUd3n.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-Cjx3QuZD.js";import"./List-EeozQLm1.js";import"./ListContext-DexBsrCf.js";import"./ListItem-DuE5etL6.js";import"./Page-K-WVuRJa.js";import"./useMediaQuery-xrU8P8pr.js";import"./Tooltip-BK1-ERF8.js";import"./Popper-ySjTxCrZ.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
