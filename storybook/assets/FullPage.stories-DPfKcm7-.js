import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-D_DdQ-Pr.js";import{T as y}from"./TestRouter-DWh6-ltq.js";import{P as l}from"./PluginHeader-D54eauDH.js";import{C as p}from"./Container-B6UxtlFq.js";import{T as t}from"./Text-B3GjbIgg.js";import{B as j}from"./BUIProvider-lwDKrzWS.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DSy8NTW0.js";import"./index-D9SZbuyE.js";import"./utils-BMKRX00a.js";import"./useObjectRef-CNuQfHH9.js";import"./useCollection-CY6tl0Yy.js";import"./useFocusRing-BihVy0GW.js";import"./Hidden-BHujS8Kb.js";import"./keyboard-D6xu7Ado.js";import"./getMetaValue-CEUpHiok.js";import"./FocusScope-g829joDk.js";import"./useEvent-BUkaHlxb.js";import"./I18nProvider-BHUdWG_M.js";import"./usePress-AR6hBwjL.js";import"./textSelection-BlZwlp1w.js";import"./useControlledState-DOQYsutZ.js";import"./Link-l1PW-NPU.js";import"./useLink-DfMN5d_F.js";import"./useHover-mF-a0KQE.js";import"./useLocalizedStringFormatter-Cs6kbPNV.js";import"./Button-UbIkb40J.js";import"./Label-KB4_Joi_.js";import"./useLabel-CVrJsnoU.js";import"./useLabels-CKbGNRe4.js";import"./number-Dxdf4kZ8.js";import"./useButton-DfYloWzG.js";import"./Menu-CMyvlci8.js";import"./Autocomplete-Sw6ZMGIg.js";import"./useLoadMoreSentinel-BHTPrcZb.js";import"./Input-BcNLM6Rd.js";import"./ListBox-C4iIArj7.js";import"./SelectionIndicator-S12sX8yu.js";import"./Text-SVa9oDG4.js";import"./useListState-CSBI_xaJ.js";import"./Dialog-DWWgH15u.js";import"./Heading-BNMDemTD.js";import"./useOverlayTriggerState-B6Fu3u8D.js";import"./VisuallyHidden-Kp9HSfUG.js";import"./animation-DxQDsEW-.js";import"./SearchField-B9-qF0ya.js";import"./FieldError-6pOfN1Y4.js";import"./Form-BCQl58BK.js";import"./useFormValidation-DAil5Fdg.js";import"./useTextField-D5P1KR8x.js";import"./useField-CezTF2-I.js";import"./useFormReset-Cqzv0uXX.js";import"./Virtualizer-Csjyw7Kz.js";import"./useFilter-BZ_L-2sw.js";import"./getNodeText-sR4PYQnE.js";import"./BUIRoutingProvider-Bv3h8emw.js";import"./Link-BULu57Bu.js";import"./Tooltip-BYE4KTvv.js";import"./useTooltipTriggerState-ClDNNtCJ.js";import"./VisuallyHidden-BQUWoVDP.js";import"./Tabs-C_wJJJB_.js";import"./useHasTabbableChild-WEnekaR_.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
})`,...s.input.parameters?.docs?.source}}};const De=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,De as __namedExportsOrder};
