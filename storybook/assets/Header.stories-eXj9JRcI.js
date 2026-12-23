import{j as e}from"./iframe-DkKyqtnf.js";import{H as o}from"./Header-BElqlaxw.js";import{P as p}from"./Page-DIn1pagN.js";import{H as r}from"./HeaderLabel-C5jyR8sK.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-C3_jKFU3.js";import"./Box-jHMQ9_E-.js";import"./styled-CyYXi80M.js";import"./Grid-CTcOqsiq.js";import"./makeStyles-DYCJ_7sQ.js";import"./Breadcrumbs-BLX8j0Xg.js";import"./index-B9sM2jn7.js";import"./Popover-BbLSnXW_.js";import"./Modal-C2foHCBy.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-BVyYvmNO.js";import"./List-VB9nXzOb.js";import"./ListContext-BHvqtCve.js";import"./ListItem-B8v6kMRa.js";import"./Link-B25Jo3AL.js";import"./index-voEXv773.js";import"./lodash-Bml4781p.js";import"./useApp-BtMOwPXO.js";import"./index-CgL8GESq.js";import"./useAnalytics-DbknWJVv.js";import"./Page-CsNMdqsR.js";import"./useMediaQuery-CoK640mM.js";import"./Tooltip-B2zUzUt1.js";import"./Popper-Bk0m3ohV.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
  type: string;
  title: string;
  subtitle: string;
}) => {
  const {
    type
  } = args;
  return <Page themeId={type}>
      <Header {...args}>{labels}</Header>
    </Page>;
}`,...t.parameters?.docs?.source}}};const z=["Default"];export{t as Default,z as __namedExportsOrder,k as default};
