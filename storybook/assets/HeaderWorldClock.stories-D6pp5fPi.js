import{j as t}from"./iframe-DTfmXPpm.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-BTrIfwVh.js";import{w as l}from"./appWrappers-Dzk8qF8q.js";import{H as a}from"./Header-DJMISUVt.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-95QH3o2q.js";import"./Grid-D-QvY8qv.js";import"./Link-DmZQSPZ1.js";import"./index-Epv78v90.js";import"./lodash-BmYBWLz6.js";import"./useApp-BWK1BRpO.js";import"./index-CYLBq16X.js";import"./useAnalytics-BCgTPWba.js";import"./makeStyles-ClrtBeWW.js";import"./WebStorage-DtvLRzdQ.js";import"./useAsync-B8prgGyX.js";import"./useMountedState-CBVKaezA.js";import"./componentData-BEday16-.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-BkZ169uU.js";import"./useIsomorphicLayoutEffect-DC-Ux8Jw.js";import"./BUIProvider-CmuyUARH.js";import"./Helmet-CftDtmhp.js";import"./Box-DMmENevo.js";import"./styled-Bhj8tEPj.js";import"./Breadcrumbs-B549xhje.js";import"./index-B9sM2jn7.js";import"./Popover-BIJBs9_G.js";import"./Modal-BLhfaGQf.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-Dv7KKhLw.js";import"./List-BEtE5Qbz.js";import"./ListContext-CdqXco6W.js";import"./ListItem-2FKgHT5h.js";import"./Page-CtW3SqFn.js";import"./useMediaQuery-CHImBudl.js";import"./Tooltip-DIOvGx96.js";import"./Popper-BYRu3_-y.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
