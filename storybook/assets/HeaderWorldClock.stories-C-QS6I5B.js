import{j as t}from"./iframe-CzZVRZU0.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-B7LFhz3S.js";import{w as l}from"./appWrappers-jIjQ8926.js";import{H as a}from"./Header-Bb3WI_VZ.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-D9roGGMA.js";import"./Grid-BqTtxVi1.js";import"./Link-BiJNgK-v.js";import"./index-Du2s5goI.js";import"./lodash-Ft_0oI1_.js";import"./useApp-nSd7fgbE.js";import"./index-pZYksnOW.js";import"./useAnalytics-DgBZVcH9.js";import"./makeStyles-Bc5iCsiz.js";import"./WebStorage-CRErOVKy.js";import"./useAsync-C0cHof4V.js";import"./useMountedState-j84ZLgUm.js";import"./componentData-DPOWHkJu.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-CW0rQPQb.js";import"./useIsomorphicLayoutEffect-CtSnwMKU.js";import"./openLink-DRaBfkjW.js";import"./BUIProvider-Bb_6HSyR.js";import"./Helmet-CVdWSa3c.js";import"./Box-CVnXsMDC.js";import"./styled-DRE1PaC8.js";import"./Breadcrumbs-kiNKe-Ao.js";import"./index-B9sM2jn7.js";import"./Popover-Xnlx4GIa.js";import"./Modal-yUirAUmb.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-B1LG95Rb.js";import"./List-DL7a-7xc.js";import"./ListContext-DkwedvKu.js";import"./ListItem-CRHgtt6w.js";import"./Page-CyJHLAWq.js";import"./useMediaQuery-Chi18fUk.js";import"./Tooltip-ftwiKMRI.js";import"./Popper-IZDuABON.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
