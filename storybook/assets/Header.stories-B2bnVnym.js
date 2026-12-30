import{j as e}from"./iframe-BlsQALJt.js";import{H as o}from"./Header-75_-56ty.js";import{P as p}from"./Page-Fyw8aCPy.js";import{H as r}from"./HeaderLabel-A8Ngf2Zx.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-CP436_8T.js";import"./Box-DpVVQf1Z.js";import"./styled-CfP5hA9z.js";import"./Grid-8KbsEndC.js";import"./makeStyles-DPymSw3k.js";import"./Breadcrumbs-Dv8WdBbA.js";import"./index-B9sM2jn7.js";import"./Popover-CRk0DawO.js";import"./Modal-TVD8cR0D.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-5hmDdAg8.js";import"./List-ChbzmSdt.js";import"./ListContext-BhlUKCac.js";import"./ListItem-BNJbMyMI.js";import"./Link-CRdVRrHi.js";import"./index-B1-Wq1so.js";import"./lodash-CMkOwGGw.js";import"./useApp-a73NJJpN.js";import"./index-BgevpaSF.js";import"./useAnalytics-DhmHcXjZ.js";import"./Page-w4rsGQ5S.js";import"./useMediaQuery-Cen45Q1L.js";import"./Tooltip-S_V143vh.js";import"./Popper-BQ6iXlB3.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
