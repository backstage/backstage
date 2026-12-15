import{aJ as h,aK as y,aL as T,aM as x,aC as S,j as e,P as _,X as V}from"./iframe-CPGc5Cov.js";import{M as j}from"./MenuBook-DgYfOR8E.js";import{S as u}from"./SearchType-LzBR5_dF.js";import{s as g,M as P}from"./api-JQSxpj_X.js";import{S as R}from"./SearchContext-8T_dMdcI.js";import{S as m}from"./Grid-CmE2cnh-.js";import"./preload-helper-PPVm8Dsz.js";import"./ExpandMore-CsZlzj_B.js";import"./useAsync-OTFHwjPm.js";import"./useMountedState-C0z-VkcE.js";import"./translation-Cd1oCaX7.js";import"./Box-BqhNiprs.js";import"./styled-B_rrHifq.js";import"./AccordionDetails-zHKaoi-Y.js";import"./index-B9sM2jn7.js";import"./Collapse-B6h-lwHP.js";import"./List-BGgL5jUV.js";import"./ListContext-B3DQhKkH.js";import"./Separator-BVfYYXp_.js";import"./Separator-B0JTLeYW.js";import"./utils-CowOA-JB.js";import"./useObjectRef-C7k0GMx_.js";import"./filterDOMProps-Biidl7th.js";import"./CollectionBuilder-B5xMLjBC.js";import"./Hidden-EVfg7Vhi.js";import"./ListItem-Bn_ZkxsB.js";import"./ListItemIcon-CDGhxUEy.js";import"./ListItemText-DFsyI8Bu.js";import"./makeStyles-D6pOHXLO.js";import"./Tabs-jFB5-zEA.js";import"./KeyboardArrowRight-meopurQF.js";import"./FormLabel-DoEN11VJ.js";import"./formControlState-DeZOjPn4.js";import"./InputLabel-BY4lSf8s.js";import"./Select-BNuDe5be.js";import"./Popover-D9cj__Nt.js";import"./Modal-9Vqh5JrY.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-CpVdbE6Z.js";import"./MenuItem-BkFEKJDL.js";import"./Checkbox-D-CdNcJ4.js";import"./SwitchBase-CMqxU3z2.js";import"./Chip-CYt504Cy.js";import"./useAnalytics-CW-c82BR.js";import"./lodash-CN_hy5Ts.js";var a={},d;function q(){if(d)return a;d=1;var r=h(),n=y();Object.defineProperty(a,"__esModule",{value:!0}),a.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"}),"Person");return a.default=l,a}var D=q();const I=S(D);var o={},v;function M(){if(v)return o;v=1;var r=h(),n=y();Object.defineProperty(o,"__esModule",{value:!0}),o.default=void 0;var p=n(T()),c=r(x()),l=(0,c.default)(p.createElement("path",{d:"M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"}),"Description");return o.default=l,o}var A=M();const b=S(A),ge={title:"Plugins/Search/SearchType",component:u,decorators:[r=>e.jsx(V,{apis:[[g,new P]],children:e.jsx(R,{children:e.jsx(m,{container:!0,direction:"row",children:e.jsx(m,{item:!0,xs:4,children:e.jsx(r,{})})})})})],tags:["!manifest"]},f=["value-1","value-2","value-3"],t=()=>e.jsx(_,{style:{padding:10},children:e.jsx(u,{name:"Search type",values:f,defaultValue:f[0]})}),i=()=>e.jsx(u.Accordion,{name:"Result Types",defaultValue:"value-1",types:[{value:"value-1",name:"Value One",icon:e.jsx(j,{})},{value:"value-2",name:"Value Two",icon:e.jsx(b,{})},{value:"value-3",name:"Value Three",icon:e.jsx(I,{})}]}),s=()=>e.jsx(u.Tabs,{defaultValue:"value-1",types:[{value:"value-1",name:"Value One"},{value:"value-2",name:"Value Two"},{value:"value-3",name:"Value Three"}]});t.__docgenInfo={description:"",methods:[],displayName:"Default"};i.__docgenInfo={description:"",methods:[],displayName:"Accordion"};s.__docgenInfo={description:"",methods:[],displayName:"Tabs"};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`() => {
  return <Paper style={{
    padding: 10
  }}>
      <SearchType name="Search type" values={values} defaultValue={values[0]} />
    </Paper>;
}`,...t.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`() => {
  return <SearchType.Accordion name="Result Types" defaultValue="value-1" types={[{
    value: 'value-1',
    name: 'Value One',
    icon: <CatalogIcon />
  }, {
    value: 'value-2',
    name: 'Value Two',
    icon: <DocsIcon />
  }, {
    value: 'value-3',
    name: 'Value Three',
    icon: <UsersGroupsIcon />
  }]} />;
}`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`() => {
  return <SearchType.Tabs defaultValue="value-1" types={[{
    value: 'value-1',
    name: 'Value One'
  }, {
    value: 'value-2',
    name: 'Value Two'
  }, {
    value: 'value-3',
    name: 'Value Three'
  }]} />;
}`,...s.parameters?.docs?.source}}};const Pe=["Default","Accordion","Tabs"];export{i as Accordion,t as Default,s as Tabs,Pe as __namedExportsOrder,ge as default};
