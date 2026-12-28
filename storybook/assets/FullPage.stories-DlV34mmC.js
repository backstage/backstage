import{aE as x,r as b,aF as f,j as e,p as P}from"./iframe-CCmbtHkd.js";import{T as y}from"./TestRouter-bGrO34fx.js";import{P as l}from"./PluginHeader-HrH_e9FS.js";import{C as p}from"./Container-C4ITmH6j.js";import{T as t}from"./Text-ByckPw4Y.js";import{B as j}from"./BUIProvider-iLynH-if.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BcpZDzK2.js";import"./index-CK4p-q5h.js";import"./utils-DXiOxQAM.js";import"./useObjectRef-ChiROROT.js";import"./useCollection-BSQulocz.js";import"./CollectionBuilder-DDmQTebG.js";import"./filterDOMProps-Dtayo38N.js";import"./openLink-Df-HDoBh.js";import"./Hidden-DkKRqrky.js";import"./keyboard-CSTRwf_e.js";import"./getMetaValue-BEted3jP.js";import"./FocusScope-1mICWjsp.js";import"./useEvent-DHWz9q34.js";import"./useFocusRing-DdQYL9Tw.js";import"./I18nProvider-K3A6EqLd.js";import"./usePress-CsWhCoxf.js";import"./textSelection-Qgp-OgiZ.js";import"./useControlledState-CZPpSca_.js";import"./Link-DYZk9sXo.js";import"./useLink-DPB6kosh.js";import"./useHover-D9bATm2k.js";import"./useLocalizedStringFormatter-OTnvAE5o.js";import"./Button-BwGp70jI.js";import"./Label-D4hQ9kpa.js";import"./useLabel-DfRnM2A-.js";import"./useLabels-BSVd0Nkd.js";import"./number-CZ-G-uzB.js";import"./useButton-DS-hDHX_.js";import"./Menu-Bl0UOp_Y.js";import"./Autocomplete-rl15AFxe.js";import"./useLoadMoreSentinel-BA4tC2SL.js";import"./Input-BmbijFw-.js";import"./ListBox-BcW2NdMF.js";import"./SelectionIndicator-yRsJBJUJ.js";import"./Separator-DuVEeCjo.js";import"./Text-Bz3jsYay.js";import"./useListState-ENSpBevO.js";import"./Dialog-gFEBGkpm.js";import"./Heading-BnWnFq-R.js";import"./useOverlayTriggerState-CEuq1blY.js";import"./VisuallyHidden-CD-c7wog.js";import"./animation-DxlfGNHF.js";import"./SearchField-DpYxd74F.js";import"./FieldError-fwvbOD4s.js";import"./Form-BJFn3kRL.js";import"./useFormValidation-CQP2143b.js";import"./useTextField-o0a3Xsbp.js";import"./useField-DAQdefsD.js";import"./useFormReset-Cn2joQqv.js";import"./Virtualizer-qyKKBmGI.js";import"./useFilter-xb7SUf5F.js";import"./getNodeText-D4-hmvl4.js";import"./BUIRoutingProvider-B0qGTvIH.js";import"./Link-BKB13ORJ.js";import"./Tooltip-3iHOxtRP.js";import"./useTooltipTriggerState-_56ewbUu.js";import"./VisuallyHidden-Cri-w8vo.js";import"./Tabs-Dw8VJ-N-.js";import"./useHasTabbableChild-D79l2a38.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
