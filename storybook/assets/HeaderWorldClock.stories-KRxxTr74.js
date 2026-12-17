import{j as t}from"./iframe-jjS6eylU.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-BQBApccW.js";import{w as l}from"./appWrappers-Bnv2aMM7.js";import{H as a}from"./Header-CVTqLM39.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-D6kocPym.js";import"./Grid-CQz9jQxQ.js";import"./Link-Bq5mCG1n.js";import"./index-DFUZIDsJ.js";import"./lodash-H2NsgfGU.js";import"./useApp-CrE6HD3o.js";import"./index-DaftK5RQ.js";import"./useAnalytics-e-3YDOc0.js";import"./makeStyles-DN9JAPld.js";import"./WebStorage-xtN6k-71.js";import"./useAsync-Dq07a3b6.js";import"./useMountedState-DKknUJ8k.js";import"./componentData-CF-y2OaW.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-DO9KFGs9.js";import"./useIsomorphicLayoutEffect-j1V762bv.js";import"./openLink-DbbFQ-i4.js";import"./BUIProvider-C9z9Znal.js";import"./Helmet-7cflG27Y.js";import"./Box-BeqrArCB.js";import"./styled-BnRj0rUc.js";import"./Breadcrumbs-D03m2lqb.js";import"./index-B9sM2jn7.js";import"./Popover-CvND8e4M.js";import"./Modal-Dx0CMQCN.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-ncaxgKP8.js";import"./List-BzIcHIAl.js";import"./ListContext-Dhd9NGVb.js";import"./ListItem-DVjV1uef.js";import"./Page-0ggZx4hV.js";import"./useMediaQuery-CN_RN6Vz.js";import"./Tooltip-irgpHXXG.js";import"./Popper-CiCx4_LN.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
