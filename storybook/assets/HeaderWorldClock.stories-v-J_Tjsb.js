import{j as t}from"./iframe-BlsQALJt.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-DkNXMERM.js";import{w as l}from"./appWrappers-kedI49bn.js";import{H as a}from"./Header-75_-56ty.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-A8Ngf2Zx.js";import"./Grid-8KbsEndC.js";import"./Link-CRdVRrHi.js";import"./index-B1-Wq1so.js";import"./lodash-CMkOwGGw.js";import"./useApp-a73NJJpN.js";import"./index-BgevpaSF.js";import"./useAnalytics-DhmHcXjZ.js";import"./makeStyles-DPymSw3k.js";import"./WebStorage-b6JNYrB0.js";import"./useAsync-BW18p3m2.js";import"./useMountedState-C45qrOPf.js";import"./componentData-yQ8SfMsE.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-CLFPiHS8.js";import"./useIsomorphicLayoutEffect-ao1X5f_1.js";import"./openLink-DVq0sGc2.js";import"./BUIProvider-USUFaPIa.js";import"./Helmet-CP436_8T.js";import"./Box-DpVVQf1Z.js";import"./styled-CfP5hA9z.js";import"./Breadcrumbs-Dv8WdBbA.js";import"./index-B9sM2jn7.js";import"./Popover-CRk0DawO.js";import"./Modal-TVD8cR0D.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-5hmDdAg8.js";import"./List-ChbzmSdt.js";import"./ListContext-BhlUKCac.js";import"./ListItem-BNJbMyMI.js";import"./Page-w4rsGQ5S.js";import"./useMediaQuery-Cen45Q1L.js";import"./Tooltip-S_V143vh.js";import"./Popper-BQ6iXlB3.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
