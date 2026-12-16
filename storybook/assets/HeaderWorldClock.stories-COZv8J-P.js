import{j as t}from"./iframe-CF0-AcsJ.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-CIgVLCMT.js";import{w as l}from"./appWrappers-Dv3TuI6U.js";import{H as a}from"./Header-B-PT_FQq.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-DJD5B8c-.js";import"./Grid-0al6eVYl.js";import"./Link-CnL7y5LB.js";import"./index--PCeHsYN.js";import"./lodash--8JkhlNf.js";import"./useApp-DPK3ZAEz.js";import"./index-4ruC6-1e.js";import"./useAnalytics-BXOm7C1D.js";import"./makeStyles-BGlpbkx1.js";import"./WebStorage-B7vvBEYE.js";import"./useAsync-tRy6dpkb.js";import"./useMountedState-CdsbrvaG.js";import"./componentData-zxwZrmeY.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-B3CSz9MN.js";import"./useIsomorphicLayoutEffect-DTefOY-k.js";import"./openLink-B85UO-Ar.js";import"./BUIProvider-BKD0U2_R.js";import"./Helmet-CVQTtckd.js";import"./Box-BgSOQ_Z8.js";import"./styled-DMis8aLC.js";import"./Breadcrumbs-Di9ySy0V.js";import"./index-B9sM2jn7.js";import"./Popover-O4vg2Qce.js";import"./Modal-DBZKlhJF.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-Chewrn7s.js";import"./List-B2w4UnVg.js";import"./ListContext-B9I49c45.js";import"./ListItem-6fIdGV13.js";import"./Page-GwA0pB7Q.js";import"./useMediaQuery-x84LIWOu.js";import"./Tooltip-BUUL4sOy.js";import"./Popper-Dh7ddTqJ.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
