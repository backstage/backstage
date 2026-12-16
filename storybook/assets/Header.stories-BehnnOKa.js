import{j as e}from"./iframe-CF0-AcsJ.js";import{H as o}from"./Header-B-PT_FQq.js";import{P as p}from"./Page-BmLEsIkZ.js";import{H as r}from"./HeaderLabel-DJD5B8c-.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-CVQTtckd.js";import"./Box-BgSOQ_Z8.js";import"./styled-DMis8aLC.js";import"./Grid-0al6eVYl.js";import"./makeStyles-BGlpbkx1.js";import"./Breadcrumbs-Di9ySy0V.js";import"./index-B9sM2jn7.js";import"./Popover-O4vg2Qce.js";import"./Modal-DBZKlhJF.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-Chewrn7s.js";import"./List-B2w4UnVg.js";import"./ListContext-B9I49c45.js";import"./ListItem-6fIdGV13.js";import"./Link-CnL7y5LB.js";import"./index--PCeHsYN.js";import"./lodash--8JkhlNf.js";import"./useApp-DPK3ZAEz.js";import"./index-4ruC6-1e.js";import"./useAnalytics-BXOm7C1D.js";import"./Page-GwA0pB7Q.js";import"./useMediaQuery-x84LIWOu.js";import"./Tooltip-BUUL4sOy.js";import"./Popper-Dh7ddTqJ.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
