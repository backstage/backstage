import{j as e}from"./iframe-C4wVI7WI.js";import{H as o}from"./Header-DGp_nM_N.js";import{P as p}from"./Page-Bx1Kyt8c.js";import{H as r}from"./HeaderLabel-2g6960SG.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-D3hjGC-4.js";import"./Box-BPvSxl3Z.js";import"./styled-BBmScHmt.js";import"./Grid-B1iFVq5z.js";import"./makeStyles-iMECJnm3.js";import"./Breadcrumbs-B9wAeXmX.js";import"./index-B9sM2jn7.js";import"./Popover-CXFYb-i2.js";import"./Modal-CBLD3AaM.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-DzM0m-sR.js";import"./List-Bz1vPQHx.js";import"./ListContext-tfaB7FmM.js";import"./ListItem-D9KNCdYQ.js";import"./Link-XnWH8fCc.js";import"./index-NkY_ynQ8.js";import"./lodash-CigJWeEn.js";import"./useApp-Cj29DGJo.js";import"./index-B1HG6wYE.js";import"./useAnalytics-B03YpC9o.js";import"./Page-CKzr43CX.js";import"./useMediaQuery-CKLes-_t.js";import"./Tooltip-Bf20Oqhc.js";import"./Popper-D33uTCnX.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
