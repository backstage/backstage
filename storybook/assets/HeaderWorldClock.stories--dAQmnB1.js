import{j as t}from"./iframe-DkKyqtnf.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-DuTYM9-8.js";import{w as l}from"./appWrappers-B-_pvonj.js";import{H as a}from"./Header-BElqlaxw.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-C5jyR8sK.js";import"./Grid-CTcOqsiq.js";import"./Link-B25Jo3AL.js";import"./index-voEXv773.js";import"./lodash-Bml4781p.js";import"./useApp-BtMOwPXO.js";import"./index-CgL8GESq.js";import"./useAnalytics-DbknWJVv.js";import"./makeStyles-DYCJ_7sQ.js";import"./WebStorage-C5GLc936.js";import"./useAsync-CwNdp7oq.js";import"./useMountedState-Ci40U0xs.js";import"./componentData-CWr0kSvc.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-BGsjnuCU.js";import"./useIsomorphicLayoutEffect-HIN2tgwl.js";import"./openLink-DpG4Olxn.js";import"./BUIProvider-vQfAM_51.js";import"./Helmet-C3_jKFU3.js";import"./Box-jHMQ9_E-.js";import"./styled-CyYXi80M.js";import"./Breadcrumbs-BLX8j0Xg.js";import"./index-B9sM2jn7.js";import"./Popover-BbLSnXW_.js";import"./Modal-C2foHCBy.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-BVyYvmNO.js";import"./List-VB9nXzOb.js";import"./ListContext-BHvqtCve.js";import"./ListItem-B8v6kMRa.js";import"./Page-CsNMdqsR.js";import"./useMediaQuery-CoK640mM.js";import"./Tooltip-B2zUzUt1.js";import"./Popper-Bk0m3ohV.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
