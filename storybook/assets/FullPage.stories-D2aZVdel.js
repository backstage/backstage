import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-DkKyqtnf.js";import{T as y}from"./TestRouter-B6bLSsXV.js";import{P as l}from"./PluginHeader-DoPTzikX.js";import{C as p}from"./Container-jroVVB-n.js";import{T as t}from"./Text-DDAP62WX.js";import{B as j}from"./BUIProvider-vQfAM_51.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CgL8GESq.js";import"./index-cilE16dX.js";import"./utils-DAGpLBEk.js";import"./useObjectRef-D8wa8JNz.js";import"./useCollection-D36zFxNJ.js";import"./CollectionBuilder-95Frlkyq.js";import"./filterDOMProps-DcWVPh56.js";import"./openLink-DpG4Olxn.js";import"./Hidden-DqQ5SiCo.js";import"./keyboard-zrZI_m1Z.js";import"./getMetaValue-BR4Hvyy1.js";import"./FocusScope-CKf9PCm-.js";import"./useEvent-tXgZS-rl.js";import"./useFocusRing-vAAO4-NG.js";import"./I18nProvider-DLmjN-vw.js";import"./usePress-8ZS98_rM.js";import"./textSelection-DTeEebRz.js";import"./useControlledState-D6vuqDcP.js";import"./Link-CvRIMzxA.js";import"./useLink-CuL8I1ir.js";import"./useHover-D7f4NjlW.js";import"./useLocalizedStringFormatter-lKZK9_-n.js";import"./Button-Dpk0USjr.js";import"./Label-CrQC5z4q.js";import"./useLabel-DzPhVi9R.js";import"./useLabels-C8sp1NFZ.js";import"./number-CdWKSGu_.js";import"./useButton-D7J8RYWt.js";import"./Menu-CCMIDkPD.js";import"./Autocomplete-EYIpyDFO.js";import"./useLoadMoreSentinel-DWtJAz30.js";import"./Input-Mk-AoW35.js";import"./ListBox-CU_BihwO.js";import"./SelectionIndicator-BONoDq_6.js";import"./Separator-LhXD5hR-.js";import"./Text-BRu7yDr7.js";import"./useListState-CihPk_OL.js";import"./Dialog-C8R_5ZX3.js";import"./Heading-Bkpr5BXi.js";import"./useOverlayTriggerState-BDe9D59u.js";import"./VisuallyHidden-Bema0iRi.js";import"./animation-DT6XK8T4.js";import"./SearchField-Bpc0XO23.js";import"./FieldError-DoGHD4hW.js";import"./Form-ClJG4eHa.js";import"./useFormValidation-BdSyZ4Ng.js";import"./useTextField-BkB3EpSa.js";import"./useField-aeYUTy41.js";import"./useFormReset-DIyIuVsk.js";import"./Virtualizer-CyhjNSvK.js";import"./useFilter-BhOg-Dpg.js";import"./getNodeText-Ck0074gl.js";import"./BUIRoutingProvider-C9bK8_sR.js";import"./Link-Dv81D1zR.js";import"./Tooltip-BvqcACg8.js";import"./useTooltipTriggerState-CWqnvWo8.js";import"./VisuallyHidden-CEqaknfA.js";import"./Tabs-DE_Va-wU.js";import"./useHasTabbableChild-DZOD-F6t.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
